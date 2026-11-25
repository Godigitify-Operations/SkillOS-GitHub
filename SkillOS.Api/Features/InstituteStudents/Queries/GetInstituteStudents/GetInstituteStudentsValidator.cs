using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteStudents;

public class GetInstituteStudentsValidator : LocalizedValidatorBase<GetInstituteStudentsQuery>
{
    public GetInstituteStudentsValidator()
    {
        GreaterThan(x => x.Page, 0);
        GreaterThan(x => x.PageSize, 0);
        LessThanOrEqualTo(x => x.PageSize, 100);
    }
}
