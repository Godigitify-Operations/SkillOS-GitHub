using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Queries.GetUniversityCourses;

public class GetUniversityCoursesValidator : LocalizedValidatorBase<GetUniversityCoursesQuery>
{
    public GetUniversityCoursesValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100);

        RuleFor(x => x.Semester)
            .GreaterThanOrEqualTo(1)
            .When(x => x.Semester.HasValue);

        RuleFor(x => x.Search)
            .MaximumLength(200)
            .When(x => !string.IsNullOrEmpty(x.Search));
    }
}

