using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLab;

public class DeleteCourseLabHandler : IRequestHandler<DeleteCourseLabCommand, ErrorOr<Success>>
{
    private readonly ICourseLabRepository _labs;
    private readonly IStringLocalizer _localizer;

    public DeleteCourseLabHandler(
        ICourseLabRepository labs,
        IStringLocalizer localizer)
    {
        _labs = labs;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(DeleteCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var lab = await _labs.Get()
            .Include(l => l.Module)
                .ThenInclude(m => m!.Course)
            .FirstOrDefaultAsync(l => l.Id == request.LabId && !l.IsDeleted, cancellationToken);

        if (lab is null || lab.Module?.Course?.Slug.ToLower() != normalizedSlug)
            return Error.NotFound(ErrorCodes.Course.LabNotFound, _localizer[ErrorCodes.Course.LabNotFound]);

        lab.Delete();
        lab.UpdatedAt = DateTime.UtcNow;

        await _labs.UpdateAsync(lab, cancellationToken);

        return Result.Success;
    }
}
