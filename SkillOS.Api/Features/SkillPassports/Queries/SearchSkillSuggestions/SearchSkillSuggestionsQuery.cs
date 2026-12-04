using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Queries.SearchSkillSuggestions;

public sealed class SearchSkillSuggestionsQuery : IRequest<ErrorOr<List<SkillSuggestionDto>>>
{
    public string? Q { get; set; }
    public SkillCategory? Category { get; set; }
    public int Limit { get; set; } = 15;
}
