using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohorts;

public class GetCohortsValidator : LocalizedValidatorBase<GetCohortsQuery>
{
    public GetCohortsValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        MaximumLength(x => x.Search, 200);

        RuleFor(x => x.CohortType)
            .IsInEnum()
            .When(x => x.CohortType.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
