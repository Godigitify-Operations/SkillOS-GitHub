using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

public class UpdateCourseLabHandler : IRequestHandler<UpdateCourseLabCommand, ErrorOr<Success>>
{
    private readonly ApplicationDbContext _db;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseLabHandler(ApplicationDbContext db, IStringLocalizer localizer)
    {
        _db = db;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(UpdateCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        // Scoped to the course in the route, so a lab id from another course is a 404, not an edit.
        var lab = await _db.CourseLabs
            .Include(l => l.StarterFiles)
            .Include(l => l.Attachments)
            .Include(l => l.TestCases)
            .FirstOrDefaultAsync(
                l => l.Id == request.LabId && l.Lesson!.Module!.Course!.Slug.ToLower() == normalizedSlug,
                cancellationToken);

        if (lab is null)
            return Error.NotFound(ErrorCodes.Course.LabNotFound, _localizer[ErrorCodes.Course.LabNotFound]);

        var labCode = request.LabCode.Trim();
        if (await CreateCourseLabHandler.LabCodeTakenAsync(_db, labCode, lab.Id, cancellationToken))
            return Error.Conflict(ErrorCodes.Course.LabCodeAlreadyExists, _localizer[ErrorCodes.Course.LabCodeAlreadyExists, labCode]);

        CourseLabWriter.Apply(_db, lab, request);
        lab.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        return Result.Success;
    }
}
