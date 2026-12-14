using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestParticipationHelper
{
    public static async Task<ErrorOr<InstituteContest>> ValidateAccessAsync(
        IInstituteContestRepository contests,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext,
        string slug,
        Guid? contestId,
        string? inviteKey,
        bool requireLive,
        CancellationToken cancellationToken)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, localizer[ErrorCodes.User.Unauthorized]);
        }

        var user = await users.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userContext.UserId && !u.IsDeleted, cancellationToken);

        var learner = await learners.Get()
            .AsNoTracking()
            .Include(l => l.Cohort)
            .FirstOrDefaultAsync(l => l.UserId == userContext.UserId && !l.IsDeleted, cancellationToken);

        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var matchingContests = await contests.Get()
            .AsSplitQuery()
            .Include(c => c.Cohorts)
            .Include(c => c.Problems)
            .Where(c => !c.IsDeleted && (contestId.HasValue ? c.Id == contestId.Value : c.Slug == normalizedSlug))
            .ToListAsync(cancellationToken);

        if (matchingContests.Count == 0)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, localizer[ErrorCodes.Contest.NotFound]);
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
                ErrorCodes.Contest.AmbiguousSlug,
                localizer[ErrorCodes.Contest.AmbiguousSlug]);
        }

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, localizer[ErrorCodes.Contest.NotFound]);
        }

        if (requireLive)
        {
            var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, DateTime.UtcNow);
            if (!string.Equals(effectiveStatus, "live", StringComparison.OrdinalIgnoreCase))
            {
                return Error.Validation(
                    ErrorCodes.Contest.NotAcceptingLiveActivity,
                    localizer[ErrorCodes.Contest.NotAcceptingLiveActivity, effectiveStatus]);
            }

            var nowUtc = DateTime.UtcNow;
            if (!contest.FlexibleStartWindow && nowUtc < contest.StartAtUtc)
            {
                return Error.Validation(
                    ErrorCodes.Contest.NotStarted,
                    localizer[ErrorCodes.Contest.NotStarted]);
            }

            var graceMinutes = ContestStatusRules.GetGraceMinutes(contest.GracePeriodEnabled);
            var outerWindowEnd = contest.EndAtUtc
                ?? contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
            if (nowUtc > outerWindowEnd)
            {
                return Error.Validation(
                    ErrorCodes.Contest.SubmissionWindowEnded,
                    localizer[ErrorCodes.Contest.SubmissionWindowEnded]);
            }

            if (!contest.FlexibleStartWindow)
            {
                var fixedDurationEnd = contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
                if (nowUtc > fixedDurationEnd)
                {
                    return Error.Validation(
                        ErrorCodes.Contest.DurationExpired,
                        localizer[ErrorCodes.Contest.DurationExpired]);
                }
            }
        }

        var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
        var isGlobal = !contest.UniversityId.HasValue;
        if (isGlobal)
        {
            if (!isPublic)
            {
                return Error.Forbidden(
                    ErrorCodes.Contest.InstituteRestricted,
                    localizer[ErrorCodes.Contest.InstituteRestricted]);
            }

            if (!string.IsNullOrWhiteSpace(inviteKey) &&
                !string.Equals(inviteKey.Trim(), contest.Code, StringComparison.OrdinalIgnoreCase))
            {
                return Error.Forbidden(
                    ErrorCodes.Contest.PublicInviteRequired,
                    localizer[ErrorCodes.Contest.PublicInviteRequired]);
            }
        }
        else if (isPublic)
        {
            var hasMatchingInviteKey = !string.IsNullOrWhiteSpace(inviteKey) &&
                string.Equals(inviteKey.Trim(), contest.Code, StringComparison.OrdinalIgnoreCase);

            var hasInvitation = user?.Email != null && await invitations.Get()
                .AsNoTracking()
                .AnyAsync(
                    si => !si.IsDeleted
                       && si.UniversityId == contest.UniversityId!.Value
                       && si.Email == user.Email
                       && (si.Status == InvitationStatus.Accepted
                           || (si.Status == InvitationStatus.Pending && si.ExpiresAt >= DateTime.UtcNow)),
                    cancellationToken);

            var isSameInstitute = learner?.UniversityId == contest.UniversityId;

            if (!hasMatchingInviteKey && !hasInvitation && !isSameInstitute)
            {
                return Error.Forbidden(
                    ErrorCodes.Contest.PublicInviteRequired,
                    localizer[ErrorCodes.Contest.PublicInviteRequired]);
            }
        }
        else
        {
            if (learner is null || learner.UniversityId != contest.UniversityId)
            {
                return Error.Forbidden(
                    ErrorCodes.Contest.InstituteRestricted,
                    localizer[ErrorCodes.Contest.InstituteRestricted]);
            }

            var allowedCohortIds = contest.Cohorts
                .Where(cc => !cc.IsDeleted)
                .Select(cc => cc.CohortId)
                .ToHashSet();

            if (allowedCohortIds.Count > 0 && (!learner.CohortId.HasValue || !allowedCohortIds.Contains(learner.CohortId.Value)))
            {
                return Error.Forbidden(
                    ErrorCodes.Contest.CohortNotEligible,
                    localizer[ErrorCodes.Contest.CohortNotEligible]);
            }
        }

        return contest;
    }

    public static async Task<ErrorOr<(InstituteContest Contest, InstituteContestParticipant Participant)>> EnsureParticipantAsync(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext,
        string slug,
        Guid? contestId,
        string? inviteKey,
        bool requireLive,
        CancellationToken cancellationToken)
    {
        var accessResult = await ValidateAccessAsync(
            contests,
            users,
            learners,
            invitations,
            localizer,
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
        var participant = await participants.Get()
            .FirstOrDefaultAsync(
                p => p.ContestId == contest.Id && p.UserId == userContext.UserId && !p.IsDeleted,
                cancellationToken);

        if (participant is null)
        {
            var user = await users.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userContext.UserId && !u.IsDeleted, cancellationToken);

            var learner = await learners.Get()
                .AsNoTracking()
                .Include(l => l.Cohort)
                .FirstOrDefaultAsync(l => l.UserId == userContext.UserId && !l.IsDeleted, cancellationToken);

            var displayName = !string.IsNullOrWhiteSpace(learner?.FullName)
                ? learner.FullName.Trim()
                : (!string.IsNullOrWhiteSpace(user?.UserName) ? user.UserName.Trim() : user?.Email ?? "Participant");

            var initials = BuildInitials(displayName);
            var rollNumber = contest.UniversityId.HasValue
                ? (await invitations.Get()
                    .AsNoTracking()
                    .Where(si => !si.IsDeleted && si.UniversityId == contest.UniversityId.Value && user != null && si.Email == user.Email)
                    .Select(si => si.RollNumber)
                    .FirstOrDefaultAsync(cancellationToken) ?? "EXT")
                : "GLOBAL";

            var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
            var section = learner?.Cohort?.Name ?? (!contest.UniversityId.HasValue ? "Global" : (isPublic ? "Public" : "Institute"));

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

            await participants.AddAsync(participant, cancellationToken);
        }

        if (requireLive && contest.FlexibleStartWindow)
        {
            var graceMinutes = ContestStatusRules.GetGraceMinutes(contest.GracePeriodEnabled);
            var participantEndUtc = participant.JoinedAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
            var effectiveEndUtc = contest.EndAtUtc.HasValue && contest.EndAtUtc.Value < participantEndUtc
                ? contest.EndAtUtc.Value
                : participantEndUtc;
            if (DateTime.UtcNow > effectiveEndUtc)
            {
                return Error.Validation(
                    ErrorCodes.Contest.PersonalDurationExpired,
                    localizer[ErrorCodes.Contest.PersonalDurationExpired]);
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
