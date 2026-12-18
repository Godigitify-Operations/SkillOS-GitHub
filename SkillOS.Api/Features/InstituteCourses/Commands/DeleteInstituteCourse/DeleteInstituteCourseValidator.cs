using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteInstituteCourse;

public sealed class DeleteInstituteCourseValidator : LocalizedValidatorBase<DeleteInstituteCourseCommand>
{
    public DeleteInstituteCourseValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
    }
}
