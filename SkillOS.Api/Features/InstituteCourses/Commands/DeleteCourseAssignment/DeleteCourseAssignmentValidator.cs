using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseAssignment;

public class DeleteCourseAssignmentValidator : LocalizedValidatorBase<DeleteCourseAssignmentCommand>
{
    public DeleteCourseAssignmentValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
        NotEmpty(x => x.AssignmentId);
    }
}
