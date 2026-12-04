using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.SearchSkillSuggestions;

public sealed class SearchSkillSuggestionsValidator : LocalizedValidatorBase<SearchSkillSuggestionsQuery>
{
    public SearchSkillSuggestionsValidator()
    {
        RuleFor(x => x.Q)
            .MaximumLength(80)
            .When(x => !string.IsNullOrWhiteSpace(x.Q))
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.Category)
            .IsInEnum()
            .When(x => x.Category.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Limit)
            .InclusiveBetween(1, 50)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
