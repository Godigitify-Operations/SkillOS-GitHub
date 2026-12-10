using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetInstituteMentors;

public class GetInstituteMentorsValidator : LocalizedValidatorBase<GetInstituteMentorsQuery>
{
    public GetInstituteMentorsValidator()
    {
        RuleFor(x => x.Page).GreaterThan(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        MaximumLength(x => x.Search, 200);
        MaximumLength(x => x.Mentor, 200);
        MaximumLength(x => x.Status, 50);
        RuleFor(x => x)
            .Must(x => !x.DateFrom.HasValue || !x.DateTo.HasValue || x.DateFrom.Value.Date <= x.DateTo.Value.Date)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
