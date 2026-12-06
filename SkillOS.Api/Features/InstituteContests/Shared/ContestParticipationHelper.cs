using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestParticipationHelper
{
    public static async Task<ErrorOr<InstituteContest>> ValidateAccessAsync(
        ApplicationDbContext dbContext,
        UserContext userContext,
        string slug,
        Guid? contestId,
        string? inviteKey,
        bool requireLive,
        CancellationToken cancellationToken)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.NotFound, "Authentication is required.");
        }

        var user = await dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userContext.UserId && !u.IsDeleted, cancellationToken);

        var learner = await dbContext.Learners
            .AsNoTracking()
            .Include(l => l.Cohort)
            .FirstOrDefaultAsync(l => l.UserId == userContext.UserId && !l.IsDeleted, cancellationToken);

        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var matchingContests = await dbContext.InstituteContests
            .AsSplitQuery()
            .Include(c => c.Cohorts)
            .Include(c => c.Problems)
            .Where(c => !c.IsDeleted && (contestId.HasValue ? c.Id == contestId.Value : c.Slug == normalizedSlug))
            .ToListAsync(cancellationToken);

        if (matchingContests.Count == 0)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Contest not found.");
        }

        InstituteContest? contest;
        if (contestId.HasValue)
        {
            contest = matchingContests[0];
        }
        else if (matchingContests.Count == 1)
        {
            contest = matchingContests[0];
        }
        else if (learner?.UniversityId is Guid learnerUnivId)
        {
            contest = matchingContests.FirstOrDefault(c => c.UniversityId == learnerUnivId)
                      ?? matchingContests.FirstOrDefault(c =>
                          string.Equals(c.Scope, "public", StringComparison.OrdinalIgnoreCase));
        }
        else
        {
            return Error.Conflict(
                ErrorCodes.Validation.InvalidRequest,
                "Multiple contests match this slug. Please specify contestId.");
        }

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Contest not found.");
        }

        if (requireLive)
        {
            if (!string.Equals(contest.Status, "live", StringComparison.OrdinalIgnoreCase))
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    $"Contest is currently '{contest.Status}' and is not accepting live activity.");
            }

            var nowUtc = DateTime.UtcNow;
            if (!contest.FlexibleStartWindow && nowUtc < contest.StartAtUtc)
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    "Contest has not started yet.");
            }

            var graceMinutes = contest.GracePeriodEnabled ? 5 : 0;
            var outerWindowEnd = contest.EndAtUtc
                ?? contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
            if (nowUtc > outerWindowEnd)
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    "Contest submission window has ended.");
            }

            if (!contest.FlexibleStartWindow)
            {
                var fixedDurationEnd = contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
                if (nowUtc > fixedDurationEnd)
                {
                    return Error.Validation(
                        ErrorCodes.Validation.InvalidRequest,
                        "Contest duration has expired.");
                }
            }
        }

        var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
        if (isPublic)
        {
            var hasMatchingInviteKey = !string.IsNullOrWhiteSpace(inviteKey) &&
                string.Equals(inviteKey.Trim(), contest.Code, StringComparison.OrdinalIgnoreCase);

            var hasInvitation = user?.Email != null && await dbContext.StudentInvitations
                .AsNoTracking()
                .AnyAsync(
                    si => !si.IsDeleted
                       && si.UniversityId == contest.UniversityId
                       && si.Email == user.Email
                       && (si.Status == InvitationStatus.Accepted
                           || (si.Status == InvitationStatus.Pending && si.ExpiresAt >= DateTime.UtcNow)),
                    cancellationToken);

            var isSameInstitute = learner?.UniversityId == contest.UniversityId;

            if (!hasMatchingInviteKey && !hasInvitation && !isSameInstitute)
            {
                return Error.Forbidden(
                    ErrorCodes.Institute.NotFound,
                    "A valid invite key or invitation is required for this Public Invitational contest.");
            }
        }
        else
        {
            if (learner is null || learner.UniversityId != contest.UniversityId)
            {
                return Error.Forbidden(
                    ErrorCodes.Institute.NotFound,
                    "This contest is restricted to members of the hosting institute.");
            }

            var allowedCohortIds = contest.Cohorts
                .Where(cc => !cc.IsDeleted)
                .Select(cc => cc.CohortId)
                .ToHashSet();

            if (allowedCohortIds.Count > 0 && (!learner.CohortId.HasValue || !allowedCohortIds.Contains(learner.CohortId.Value)))
            {
                return Error.Forbidden(
                    ErrorCodes.Institute.NotFound,
                    "You are not assigned to an eligible cohort for this contest.");
            }
        }

        return contest;
    }

    public static async Task<ErrorOr<(InstituteContest Contest, InstituteContestParticipant Participant)>> EnsureParticipantAsync(
        ApplicationDbContext dbContext,
        UserContext userContext,
        string slug,
        Guid? contestId,
        string? inviteKey,
        bool requireLive,
        CancellationToken cancellationToken)
    {
        var accessResult = await ValidateAccessAsync(
            dbContext,
            userContext,
            slug,
            contestId,
            inviteKey,
            requireLive,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var contest = accessResult.Value;
        var participant = await dbContext.InstituteContestParticipants
            .FirstOrDefaultAsync(
                p => p.ContestId == contest.Id && p.UserId == userContext.UserId && !p.IsDeleted,
                cancellationToken);

        if (participant is null)
        {
            var user = await dbContext.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userContext.UserId && !u.IsDeleted, cancellationToken);

            var learner = await dbContext.Learners
                .AsNoTracking()
                .Include(l => l.Cohort)
                .FirstOrDefaultAsync(l => l.UserId == userContext.UserId && !l.IsDeleted, cancellationToken);

            var displayName = !string.IsNullOrWhiteSpace(learner?.FullName)
                ? learner.FullName.Trim()
                : (!string.IsNullOrWhiteSpace(user?.UserName) ? user.UserName.Trim() : user?.Email ?? "Participant");

            var initials = BuildInitials(displayName);
            var rollNumber = await dbContext.StudentInvitations
                .AsNoTracking()
                .Where(si => !si.IsDeleted && si.UniversityId == contest.UniversityId && user != null && si.Email == user.Email)
                .Select(si => si.RollNumber)
                .FirstOrDefaultAsync(cancellationToken) ?? "EXT";

            var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
            var section = learner?.Cohort?.Name ?? (isPublic ? "Public" : "Institute");

            participant = new InstituteContestParticipant
            {
                Id = Guid.NewGuid(),
                ContestId = contest.Id,
                UserId = userContext.UserId,
                StudentNameSnapshot = displayName,
                InitialsSnapshot = initials,
                RollNumberSnapshot = rollNumber,
                SectionSnapshot = section,
                JoinedAtUtc = DateTime.UtcNow,
                LastActiveAtUtc = DateTime.UtcNow,
                TotalScore = 0,
                PenaltySeconds = 0,
                TabSwitches = 0,
                IntegrityNote = "Clean",
            };

            await dbContext.InstituteContestParticipants.AddAsync(participant, cancellationToken);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        if (requireLive && contest.FlexibleStartWindow)
        {
            var graceMinutes = contest.GracePeriodEnabled ? 5 : 0;
            var participantEndUtc = participant.JoinedAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
            if (DateTime.UtcNow > participantEndUtc)
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    "Your personal contest duration has expired.");
            }
        }

        return (contest, participant);
    }

    private static string BuildInitials(string name)
    {
        var parts = name.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Length == 0) return "P";
        if (parts.Length == 1) return parts[0][..Math.Min(2, parts[0].Length)].ToUpperInvariant();
        return $"{char.ToUpperInvariant(parts[0][0])}{char.ToUpperInvariant(parts[^1][0])}";
    }
}
