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

        var assignment = await _assignments.Get()
            .Include(a => a.Module)
                .ThenInclude(m => m!.Course)
            .FirstOrDefaultAsync(a => a.Id == request.AssignmentId && !a.IsDeleted, cancellationToken);

        if (assignment is null || assignment.Module?.Course?.Slug.ToLower() != normalizedSlug)
            return Error.NotFound(ErrorCodes.Course.AssignmentNotFound, _localizer[ErrorCodes.Course.AssignmentNotFound]);

        assignment.Delete();
        assignment.UpdatedAt = DateTime.UtcNow;

        await _assignments.UpdateAsync(assignment, cancellationToken);

        return Result.Success;
    }
}
