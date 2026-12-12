using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Commands.UpdateCourse;

public class UpdateCourseValidator : LocalizedValidatorBase<UpdateCourseCommand>
{
    public UpdateCourseValidator()
    {
        NotEmpty(x => x.Slug);
        Include(new SkillOsCourseFieldsValidator());
    }
}
