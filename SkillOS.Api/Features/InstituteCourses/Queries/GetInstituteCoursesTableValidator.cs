using FluentValidation;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetInstituteCoursesTableValidator : SearchQueryValidatorBase<GetInstituteCoursesTableQuery, InstituteCourseTableRowDto>
{
    public GetInstituteCoursesTableValidator()
    {
        RuleFor(x => x.Semester!.Value)
            .InclusiveBetween(1, 12)
            .When(x => x.Semester.HasValue);
    }
}
