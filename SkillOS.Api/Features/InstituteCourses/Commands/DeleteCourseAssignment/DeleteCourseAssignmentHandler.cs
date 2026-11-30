using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseAssignment;

public class DeleteCourseAssignmentHandler : IRequestHandler<DeleteCourseAssignmentCommand, ErrorOr<Success>>
{
    private readonly ICourseAssignmentRepository _assignments;
    private readonly IStringLocalizer _localizer;

    public DeleteCourseAssignmentHandler(
        ICourseAssignmentRepository assignments,
        IStringLocalizer localizer)
    {
        _assignments = assignments;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(DeleteCourseAssignmentCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var belongsToCourse = await _assignments.Get()
            .AsNoTracking()
            .AnyAsync(a => a.Id == request.AssignmentId &&
                           !a.IsDeleted &&
                           a.Module != null &&
                           a.Module.Course != null &&
                           a.Module.Course.Slug.ToLower() == normalizedSlug,
                      cancellationToken);

        if (!belongsToCourse)
            return Error.NotFound(ErrorCodes.Course.AssignmentNotFound, _localizer[ErrorCodes.Course.AssignmentNotFound]);

        var assignment = await _assignments.Get()
            .FirstOrDefaultAsync(a => a.Id == request.AssignmentId && !a.IsDeleted, cancellationToken);

        if (assignment is null)
            return Error.NotFound(ErrorCodes.Course.AssignmentNotFound, _localizer[ErrorCodes.Course.AssignmentNotFound]);

        assignment.Delete();
        assignment.UpdatedAt = DateTime.UtcNow;

        await _assignments.UpdateAsync(assignment, cancellationToken);

        return Result.Success;
    }
}
