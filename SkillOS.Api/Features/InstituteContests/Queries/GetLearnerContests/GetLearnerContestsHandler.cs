using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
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

        var nowUtc = DateTime.UtcNow;

        var counts = await baseVisibleQuery
            .GroupBy(_ => 1)
            .Select(g => new
            {
                AllCount = g.Count(),
                OngoingCount = g.Count(c =>
                    (c.Status == "live" || (c.Status == "upcoming" && c.StartAtUtc <= nowUtc))
                    && (c.EndAtUtc != null
                        ? c.EndAtUtc > nowUtc
                        : c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? ContestStatusRules.DefaultGracePeriodMinutes : 0)) > nowUtc)),
                UpcomingCount = g.Count(c => c.Status == "upcoming" && c.StartAtUtc > nowUtc),
                CompletedCount = g.Count(c =>
                    (c.Status != "live" && c.Status != "upcoming")
                    || (c.EndAtUtc != null
                        ? c.EndAtUtc <= nowUtc
                        : c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? ContestStatusRules.DefaultGracePeriodMinutes : 0)) <= nowUtc)),
                MyContestsCount = userId == Guid.Empty
                    ? 0
                    : g.Count(c => c.Participants.Any(p => p.UserId == userId && !p.IsDeleted)),
            })
            .FirstOrDefaultAsync(cancellationToken);

        var filterFacets = await baseVisibleQuery
            .Select(c => new { c.Domains, c.CompetencyTier })
            .ToListAsync(cancellationToken);

        var skillOptions = filterFacets
            .SelectMany(c => c.Domains)
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var difficultyOptions = filterFacets
            .Select(c => string.IsNullOrWhiteSpace(c.CompetencyTier) ? "Intermediate" : c.CompetencyTier.Trim())
            .Where(d => !string.IsNullOrWhiteSpace(d))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(d => d, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var summary = new LearnerContestsSummaryDto(
            AllCount: counts?.AllCount ?? 0,
            OngoingCount: counts?.OngoingCount ?? 0,
            UpcomingCount: counts?.UpcomingCount ?? 0,
            CompletedCount: counts?.CompletedCount ?? 0,
            MyContestsCount: counts?.MyContestsCount ?? 0,
            SkillOptions: skillOptions,
            DifficultyOptions: difficultyOptions);

        var filteredQuery = baseVisibleQuery;

        if (request.MineOnly)
        {
            filteredQuery = filteredQuery.Where(c =>
                userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted));
        }

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var targetStatus = request.Status.Trim().ToLowerInvariant();
            if (targetStatus == "live" || targetStatus == "ongoing")
            {
                filteredQuery = filteredQuery.Where(c =>
                    (c.Status == "live" || (c.Status == "upcoming" && c.StartAtUtc <= nowUtc))
                    && (c.EndAtUtc != null
                        ? c.EndAtUtc > nowUtc
                        : c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? ContestStatusRules.DefaultGracePeriodMinutes : 0)) > nowUtc));
            }
            else if (targetStatus == "upcoming")
            {
                filteredQuery = filteredQuery.Where(c => c.Status == "upcoming" && c.StartAtUtc > nowUtc);
            }
            else
            {
                filteredQuery = filteredQuery.Where(c =>
                    (c.Status != "live" && c.Status != "upcoming")
                    || (c.EndAtUtc != null
                        ? c.EndAtUtc <= nowUtc
                        : c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? ContestStatusRules.DefaultGracePeriodMinutes : 0)) <= nowUtc));
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Skill) &&
            !string.Equals(request.Skill, "all", StringComparison.OrdinalIgnoreCase))
        {
            var skillLower = request.Skill.Trim().ToLower();
            filteredQuery = filteredQuery.Where(c =>
                c.Domains.Any(t => t.ToLower() == skillLower));
        }

        if (!string.IsNullOrWhiteSpace(request.Difficulty) &&
            !string.Equals(request.Difficulty, "all", StringComparison.OrdinalIgnoreCase))
        {
            var difficultyLower = request.Difficulty.Trim().ToLower();
            if (difficultyLower == "intermediate")
            {
                filteredQuery = filteredQuery.Where(c =>
                    c.CompetencyTier == null
                    || c.CompetencyTier == ""
                    || c.CompetencyTier.ToLower() == "intermediate");
            }
            else
            {
                filteredQuery = filteredQuery.Where(c =>
                    c.CompetencyTier != null && c.CompetencyTier.ToLower() == difficultyLower);
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var termLower = request.Search.Trim().ToLower();
            filteredQuery = filteredQuery.Where(c =>
                c.Title.ToLower().Contains(termLower)
                || c.Code.ToLower().Contains(termLower)
                || (c.Subtitle != null && c.Subtitle.ToLower().Contains(termLower))
                || c.Domains.Any(t => t.ToLower().Contains(termLower)));
        }

        var totalCount = await filteredQuery.CountAsync(cancellationToken);
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 50);

        var projected = await filteredQuery
            .OrderByDescending(c => c.Status == "live")
            .ThenBy(c => c.Status == "upcoming" ? 0 : 1)
            .ThenBy(c => c.StartAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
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
                c.GracePeriodEnabled,
                ProblemsCount = c.Problems.Count(p => !p.IsDeleted),
                ParticipantsCount = c.Participants.Count(p => !p.IsDeleted),
                c.StartAtUtc,
                c.EndAtUtc,
                c.Domains,
                IsJoined = userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted),
                HasSubmitted = userId != Guid.Empty
                    && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted && p.CompletedAtUtc != null),
                IsCancelled = userId != Guid.Empty
                    && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted
                        && p.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled),
            })
            .ToListAsync(cancellationToken);

        static string NormalizeLearnerStatus(string status)
        {
            if (string.Equals(status, "live", StringComparison.OrdinalIgnoreCase)) return "ongoing";
            if (string.Equals(status, "upcoming", StringComparison.OrdinalIgnoreCase)) return "upcoming";
            return "completed";
        }

        var items = projected.Select(c =>
        {
            var phase = ContestStatusRules.ResolveEffectiveStatus(
                    c.Status,
                    c.StartAtUtc,
                    c.EndAtUtc,
                    c.DurationMinutes,
                    c.GracePeriodEnabled,
                    nowUtc);
            var studentStatus = ContestStatusRules.ResolveStudentStatus(c.IsJoined, c.HasSubmitted, c.IsCancelled);
            var registrationOpen = ContestStatusRules.IsRegistrationOpen(phase);
            return new LearnerContestCardDto(
                c.Id,
                c.Slug,
                c.Code,
                c.Title,
                c.Subtitle,
                NormalizeLearnerStatus(phase),
                c.Scope,
                c.Category,
                string.IsNullOrWhiteSpace(c.CompetencyTier) ? "Intermediate" : c.CompetencyTier,
                c.DurationMinutes,
                c.ProblemsCount,
                c.ParticipantsCount,
                c.StartAtUtc.ToString("O", CultureInfo.InvariantCulture),
                c.EndAtUtc?.ToString("O", CultureInfo.InvariantCulture),
                c.Domains,
                c.IsJoined,
                c.HasSubmitted,
                phase,
                registrationOpen,
                studentStatus,
                ContestStatusRules.ResolveStudentAction(phase, registrationOpen, studentStatus));
        }).ToList();

        return new LearnerContestsPageDto(
            Items: items,
            TotalCount: totalCount,
            Page: page,
            PageSize: pageSize,
            Summary: summary);
    }
}
