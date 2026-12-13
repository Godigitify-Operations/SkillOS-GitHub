using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

/// <summary>
/// Validates catalog paging bounds (1..100). Uses <see cref="LocalizedValidatorBase{T}"/> rather than
/// <see cref="SearchQueryValidatorBase{TQuery, TResponse}"/> because <see cref="GetInstituteContestsQuery"/>
/// returns <c>InstituteContestsPageDto</c> (items + summary KPIs) rather than <c>PagedResult&lt;T&gt;</c>.
/// </summary>
public sealed class GetInstituteContestsValidator : LocalizedValidatorBase<GetInstituteContestsQuery>
{
    public GetInstituteContestsValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Sort)
            .Must(sort => sort is null
                || string.Equals(sort, GetInstituteContestsHandler.SortNewest, StringComparison.OrdinalIgnoreCase)
                || string.Equals(sort, GetInstituteContestsHandler.SortStartAt, StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
