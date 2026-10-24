using MediatR;
using ErrorOr;

namespace SkillOS.Domain.Common;

/// <summary>
/// Non-generic view over a search query, exposing the exact-match filter bag.
/// Lets cross-cutting code (e.g. promoting unknown query-string keys to filters)
/// operate on any <see cref="SearchQuery{TResponse}"/> without knowing TResponse.
/// </summary>
public interface ISearchQuery
{
    /// <summary>Dictionary of field:value for exact match filtering.</summary>
    Dictionary<string, string>? Filters { get; set; }
}

/// <summary>
/// Base class for all paginated list queries.
/// Provides search, sort, pagination, exact-match filters, and global filters (IsDeleted, IsActive).
/// All "List" queries should inherit from this.
/// </summary>
public abstract class SearchQuery<TResponse> : ISearchQuery, IRequest<ErrorOr<PagedResult<TResponse>>>
{
    // --- Pagination ---
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;

    // --- Text search ---
    /// <summary>Free-text search across entity-configured fields.</summary>
    public string? Search { get; set; }

    // --- Sorting ---
    public string? SortBy { get; set; }
    public string SortDirection { get; set; } = "asc";

    // --- Exact-match filters ---
    /// <summary>Dictionary of field:value for exact match filtering.</summary>
    public Dictionary<string, string>? Filters { get; set; }

    // --- Global filters ---
    /// <summary>Default: false — exclude soft-deleted records.</summary>
    public bool IncludeDeleted { get; set; } = false;

    /// <summary>Default: null — return both active and inactive. Set true/false to filter.</summary>
    public bool? IsActive { get; set; }
}
