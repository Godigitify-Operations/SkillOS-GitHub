using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Queries;

public class GetCourseDetailsValidator : LocalizedValidatorBase<GetCourseDetailsQuery>
{
    public GetCourseDetailsValidator()
    {
        NotEmpty(x => x.Slug);
        MaximumLength(x => x.Slug, 200);
    }
}

