using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetCourseContentManagerDetailValidator : LocalizedValidatorBase<GetCourseContentManagerDetailQuery>
{
    public GetCourseContentManagerDetailValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
    }
}

