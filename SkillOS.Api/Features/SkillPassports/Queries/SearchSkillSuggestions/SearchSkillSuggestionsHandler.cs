using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.SearchSkillSuggestions;

public sealed class SearchSkillSuggestionsHandler
    : IRequestHandler<SearchSkillSuggestionsQuery, ErrorOr<List<SkillSuggestionDto>>>
{
    private readonly ISkillCatalogRepository _catalogRepository;
    private readonly ISkillPassportRepository _passportRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public SearchSkillSuggestionsHandler(
        ISkillCatalogRepository catalogRepository,
        ISkillPassportRepository passportRepository,
        ILearnerRepository learnerRepository,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _catalogRepository = catalogRepository;
        _passportRepository = passportRepository;
        _learnerRepository = learnerRepository;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<List<SkillSuggestionDto>>> Handle(
        SearchSkillSuggestionsQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var learner = await _learnerRepository.Get()
            .Include(l => l.TargetRole)
            .FirstOrDefaultAsync(l => l.UserId == userId, cancellationToken);

        var targetRoles = new List<string>();
        if (learner != null)
        {
            if (learner.TargetRole != null && !string.IsNullOrWhiteSpace(learner.TargetRole.Title))
                targetRoles.Add(learner.TargetRole.Title);
            if (!string.IsNullOrWhiteSpace(learner.CustomRole))
                targetRoles.Add(learner.CustomRole);
            if (learner.TargetRoles is { Count: > 0 })
                targetRoles.AddRange(learner.TargetRoles);
        }

        var passport = await _passportRepository.GetWithSkillsByUserIdAsync(userId, cancellationToken);
        var existingSkills = passport?.Skills
            .Where(s => !s.IsDeleted)
            .Select(s => s.SkillName)
            .ToList() ?? [];

        var items = await _catalogRepository.SearchSuggestionsAsync(
            request.Q,
            request.Category,
            targetRoles,
            existingSkills,
            request.Limit,
            cancellationToken);

        var roleTokens = targetRoles
            .SelectMany(r => r.Split([' ', '/', '(', ')', ',', '&', '-'], StringSplitOptions.RemoveEmptyEntries))
            .Select(t => t.Trim())
            .Where(t => t.Length >= 2)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        return items.Select(item => new SkillSuggestionDto
        {
            Name = item.Name,
            Category = item.Category.ToDisplayName(),
            IconKey = item.IconKey,
            IsRecommended = !string.IsNullOrWhiteSpace(item.RelatedRoles) &&
                            roleTokens.Any(t => item.RelatedRoles.Contains(t, StringComparison.OrdinalIgnoreCase)),
        }).ToList();
    }
}
