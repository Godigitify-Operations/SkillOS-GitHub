using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteStudents;

public class GetInstituteStudentsValidator : LocalizedValidatorBase<GetInstituteStudentsQuery>
{
    public GetInstituteStudentsValidator()
    {
        GreaterThan(x => x.Page, 0);
        GreaterThan(x => x.PageSize, 0);
        LessThanOrEqualTo(x => x.PageSize, 100);
        MaximumLength(x => x.Search, 200);
        MaximumLength(x => x.Student, 200);
        MaximumLength(x => x.RollNumber, 100);
        MaximumLength(x => x.BatchName, 200);
        MaximumLength(x => x.Status, 50);
        RuleFor(x => x)
            .Must(x => !x.DateFrom.HasValue || !x.DateTo.HasValue || x.DateFrom.Value.Date <= x.DateTo.Value.Date)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
