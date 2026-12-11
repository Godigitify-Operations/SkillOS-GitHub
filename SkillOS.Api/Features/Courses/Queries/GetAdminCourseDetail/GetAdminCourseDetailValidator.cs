using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Queries.GetAdminCourseDetail;

public class GetAdminCourseDetailValidator : LocalizedValidatorBase<GetAdminCourseDetailQuery>
{
    public GetAdminCourseDetailValidator()
    {
        NotEmpty(x => x.Slug);
        MaximumLength(x => x.Slug, 200);
    }
}
