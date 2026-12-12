using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Commands.CreateCourse;

public class CreateCourseValidator : LocalizedValidatorBase<CreateCourseCommand>
{
    public CreateCourseValidator()
    {
        Include(new SkillOsCourseFieldsValidator());
    }
}
