using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

public class GetInstituteCoursesValidator : SearchQueryValidatorBase<GetInstituteCoursesQuery, InstituteCourseTableRowDto>
{
    public GetInstituteCoursesValidator()
    {
        RuleFor(x => x.Semester!.Value)
            .InclusiveBetween(1, 12)
            .When(x => x.Semester.HasValue);
    }
}
