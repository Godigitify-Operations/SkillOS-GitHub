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

        var courseExists = await _labs.Get()
            .AnyAsync(l => l.Id == request.LabId && l.Module!.Course!.Slug.ToLower() == normalizedSlug && !l.IsDeleted, cancellationToken);

        if (!courseExists)
            return Error.NotFound(ErrorCodes.Course.LabNotFound, _localizer[ErrorCodes.Course.LabNotFound]);

        var lab = await _labs.FindFirstAsync(l => l.Id == request.LabId && !l.IsDeleted, cancellationToken);
        if (lab is null)
            return Error.NotFound(ErrorCodes.Course.LabNotFound, _localizer[ErrorCodes.Course.LabNotFound]);

        await _labs.SoftDeleteAsync(lab, cancellationToken);

        return Result.Success;
    }
}
