using SkillOS.Domain.Common;
using FluentValidation;

namespace SkillOS.Api.Shared.Validation;

/// <summary>
/// Base validator for all SearchQuery-derived queries.
/// Provides standard pagination and sorting validation rules.
/// </summary>
public abstract class SearchQueryValidatorBase<TQuery, TResponse> : LocalizedValidatorBase<TQuery>
    where TQuery : SearchQuery<TResponse>
{
    protected SearchQueryValidatorBase()
    {
        NotEmpty(x => x.Page);
        GreaterThan(x => x.Page, 0);
        NotEmpty(x => x.PageSize);
        GreaterThan(x => x.PageSize, 0);
        LessThanOrEqualTo(x => x.PageSize, 100);
        NotEmpty(x => x.SortDirection);
        Matches(x => x.SortDirection, @"^(asc|desc)$");
    }
}
