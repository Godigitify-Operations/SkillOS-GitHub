using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContests;

public sealed class GetLearnerContestsHandler
    : IRequestHandler<GetLearnerContestsQuery, ErrorOr<LearnerContestsPageDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly ILearnerRepository _learners;
    private readonly UserContext _userContext;

    public GetLearnerContestsHandler(
        IInstituteContestRepository contests,
        ILearnerRepository learners,
        UserContext userContext)
    {
        _contests = contests;
        _learners = learners;
        _userContext = userContext;
    }

    public async Task<ErrorOr<LearnerContestsPageDto>> Handle(
        GetLearnerContestsQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        var learner = userId == Guid.Empty
            ? null
            : await _learners.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.UserId == userId && !l.IsDeleted, cancellationToken);

        var universityId = learner?.UniversityId;
        var cohortId = learner?.CohortId;

        var baseVisibleQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted
                     && c.Status != "draft"
                     && (c.Scope == "public"
                         || (userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted))
                         || (universityId.HasValue
                             && c.UniversityId == universityId.Value
                             && (!c.Cohorts.Any(cc => !cc.IsDeleted)
                                 || (cohortId.HasValue && c.Cohorts.Any(cc => !cc.IsDeleted && cc.CohortId == cohortId.Value))))));

        var projected = await baseVisibleQuery
            .OrderByDescending(c => c.Status == "live")
            .ThenBy(c => c.Status == "upcoming" ? 0 : 1)
            .ThenBy(c => c.StartAtUtc)
            .Select(c => new
            {
                c.Id,
                c.Slug,
                c.Code,
                c.Title,
                c.Subtitle,
                c.Status,
                c.Scope,
                c.Category,
                c.CompetencyTier,
                c.DurationMinutes,
                ProblemsCount = c.Problems.Count(p => !p.IsDeleted),
                ParticipantsCount = c.Participants.Count(p => !p.IsDeleted),
                c.StartAtUtc,
                c.EndAtUtc,
                c.Domains,
                IsJoined = userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted),
            })
            .ToListAsync(cancellationToken);

        static string NormalizeLearnerStatus(string status)
        {
            if (string.Equals(status, "live", StringComparison.OrdinalIgnoreCase)) return "ongoing";
            if (string.Equals(status, "upcoming", StringComparison.OrdinalIgnoreCase)) return "upcoming";
            return "completed";
        }

        var mapped = projected.Select(c => new LearnerContestCardDto(
            c.Id,
            c.Slug,
            c.Code,
            c.Title,
            c.Subtitle,
            NormalizeLearnerStatus(c.Status),
            c.Scope,
            c.Category,
            string.IsNullOrWhiteSpace(c.CompetencyTier) ? "Intermediate" : c.CompetencyTier,
            c.DurationMinutes,
            c.ProblemsCount,
            c.ParticipantsCount,
            c.StartAtUtc.ToString("O", CultureInfo.InvariantCulture),
            c.EndAtUtc?.ToString("O", CultureInfo.InvariantCulture),
            c.Domains,
            c.IsJoined)).ToList();

        var skillOptions = mapped
            .SelectMany(c => c.Tags)
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var difficultyOptions = mapped
            .Select(c => c.Difficulty.Trim())
            .Where(d => !string.IsNullOrWhiteSpace(d))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(d => d, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var summary = new LearnerContestsSummaryDto(
            AllCount: mapped.Count,
            OngoingCount: mapped.Count(c => c.Status == "ongoing"),
            UpcomingCount: mapped.Count(c => c.Status == "upcoming"),
            CompletedCount: mapped.Count(c => c.Status == "completed"),
            MyContestsCount: mapped.Count(c => c.IsJoined),
            SkillOptions: skillOptions,
            DifficultyOptions: difficultyOptions);

        IEnumerable<LearnerContestCardDto> filtered = mapped;

        if (request.MineOnly)
        {
            filtered = filtered.Where(c => c.IsJoined);
        }

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var targetStatus = request.Status.Trim().ToLowerInvariant();
            if (targetStatus == "live") targetStatus = "ongoing";
            if (targetStatus == "ended") targetStatus = "completed";
            filtered = filtered.Where(c => c.Status == targetStatus);
        }

        if (!string.IsNullOrWhiteSpace(request.Skill) &&
            !string.Equals(request.Skill, "all", StringComparison.OrdinalIgnoreCase))
        {
            var skill = request.Skill.Trim();
            filtered = filtered.Where(c => c.Tags.Any(t => string.Equals(t, skill, StringComparison.OrdinalIgnoreCase)));
        }

        if (!string.IsNullOrWhiteSpace(request.Difficulty) &&
            !string.Equals(request.Difficulty, "all", StringComparison.OrdinalIgnoreCase))
        {
            var difficulty = request.Difficulty.Trim();
            filtered = filtered.Where(c => string.Equals(c.Difficulty, difficulty, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim();
            filtered = filtered.Where(c =>
                c.Title.Contains(term, StringComparison.OrdinalIgnoreCase)
                || c.Code.Contains(term, StringComparison.OrdinalIgnoreCase)
                || (!string.IsNullOrWhiteSpace(c.Subtitle) && c.Subtitle.Contains(term, StringComparison.OrdinalIgnoreCase))
                || c.Tags.Any(t => t.Contains(term, StringComparison.OrdinalIgnoreCase)));
        }

        var filteredList = filtered.ToList();
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 50);
        var items = filteredList
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return new LearnerContestsPageDto(
            Items: items,
            TotalCount: filteredList.Count,
            Page: page,
            PageSize: pageSize,
            Summary: summary);
    }
}
