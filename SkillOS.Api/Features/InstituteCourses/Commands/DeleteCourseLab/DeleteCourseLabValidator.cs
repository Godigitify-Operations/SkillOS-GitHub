using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLab;

public class DeleteCourseLabValidator : LocalizedValidatorBase<DeleteCourseLabCommand>
{
    public DeleteCourseLabValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
        NotEmpty(x => x.LabId);
    }
}
