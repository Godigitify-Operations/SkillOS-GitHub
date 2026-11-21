using MediatR;
using ErrorOr;

namespace SkillOS.Domain.Common;

/// <summary>Non-generic view of a search query's filter bag, for code that doesn't know TResponse.</summary>
public interface ISearchQuery
{
    Dictionary<string, string>? Filters { get; set; }
}

/// <summary>Base for paginated list queries: search, sort, paging, exact-match and global filters.</summary>
public abstract class SearchQuery<TResponse> : ISearchQuery, IRequest<ErrorOr<PagedResult<TResponse>>>
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;

    public string? Search { get; set; }

    public string? SortBy { get; set; }
    public string SortDirection { get; set; } = "asc";

    public Dictionary<string, string>? Filters { get; set; }

    /// <summary>False excludes soft-deleted rows.</summary>
    public bool IncludeDeleted { get; set; } = false;

    /// <summary>Null returns both active and inactive rows.</summary>
    public bool? IsActive { get; set; }
}
