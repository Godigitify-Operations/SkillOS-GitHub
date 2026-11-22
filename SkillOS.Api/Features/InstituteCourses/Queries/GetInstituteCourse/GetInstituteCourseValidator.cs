using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourse;

public class GetInstituteCourseValidator : LocalizedValidatorBase<GetInstituteCourseQuery>
{
    public GetInstituteCourseValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
    }
}

