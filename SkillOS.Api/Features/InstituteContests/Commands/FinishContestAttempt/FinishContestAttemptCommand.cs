using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.FinishContestAttempt;

public sealed record FinishContestAttemptCommand(
    string Slug,
    IReadOnlyDictionary<string, string>? Drafts = null,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<bool>>;

public sealed class FinishContestAttemptHandler(
    IInstituteContestRepository contests,
    IInstituteContestParticipantRepository participants,
    IInstituteContestSubmissionRepository submissions,
    IUserRepository users,
    ILearnerRepository learners,
    IStudentInvitationRepository invitations,
    ApplicationDbContext db,
    IStringLocalizer localizer,
    UserContext userContext)
    : IRequestHandler<FinishContestAttemptCommand, ErrorOr<bool>>
{
    public async Task<ErrorOr<bool>> Handle(FinishContestAttemptCommand request, CancellationToken cancellationToken)
    {
        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
            contests,
            participants,
            users,
            learners,
            invitations,
            localizer,
            userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: false,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var (contest, participant) = accessResult.Value;
        var nowUtc = DateTime.UtcNow;

        await using var tx = await db.Database.BeginTransactionAsync(cancellationToken);
        var participantQuery = db.Set<SkillOS.Domain.InstituteContests.InstituteContestParticipant>()
            .Where(p => p.Id == participant.Id && !p.IsDeleted);
        var lockAcquired = await participantQuery.ExecuteUpdateAsync(
            setters => setters.SetProperty(p => p.LastActiveAtUtc, p => p.LastActiveAtUtc), cancellationToken);
        if (lockAcquired == 0)
            return Error.NotFound(ErrorCodes.Contest.ParticipantNotFound, localizer[ErrorCodes.Contest.ParticipantNotFound]);

        var trackedParticipant = await participantQuery.FirstAsync(cancellationToken);
        await db.Entry(trackedParticipant).ReloadAsync(cancellationToken);
        participant = trackedParticipant;

        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, nowUtc);
        if (string.Equals(effectiveStatus, "upcoming", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(effectiveStatus, "draft", StringComparison.OrdinalIgnoreCase))
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                localizer[ErrorCodes.Contest.NotAcceptingLiveActivity, effectiveStatus]);
        }

        var graceMinutes = ContestStatusRules.GetGraceMinutes(contest.GracePeriodEnabled);
        var flushBuffer = TimeSpan.FromMinutes(2);
        var outerEndUtc = (contest.EndAtUtc ?? contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes)).Add(flushBuffer);
        var personalEndUtc = contest.FlexibleStartWindow
            ? participant.JoinedAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes).Add(flushBuffer)
            : outerEndUtc;
        if (nowUtc > outerEndUtc || nowUtc > personalEndUtc)
        {
            return Error.Validation(
                ErrorCodes.Contest.SubmissionWindowEnded,
                localizer[ErrorCodes.Contest.SubmissionWindowEnded]);
        }

        if (participant.CompletedAtUtc.HasValue)
        {
            return true;
        }

        if (participant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                participant.CancellationReason ?? participant.IntegrityNote);
        }

        if (contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                "Tab switch limit exceeded. Submissions are locked until an administrator approves re-entry.");
        }

        string? finalDraftsJson = null;
        var hasFinalDraftSnapshot = false;
        if (request.Drafts is { Count: > 0 })
        {
            var serialized = ContestAutoSubmitHelper.SerializeDrafts(request.Drafts);
            if (serialized is null)
                return Error.Validation(ErrorCodes.Contest.SourceTooLarge, localizer[ErrorCodes.Contest.SourceTooLarge]);
            finalDraftsJson = serialized;
            hasFinalDraftSnapshot = true;
        }

        if (hasFinalDraftSnapshot)
            participant.DraftsJson = finalDraftsJson;
        participant.LastActiveAtUtc = nowUtc;
        participant.UpdatedAt = nowUtc;
        participant.UpdatedBy = userContext.UserId;
        await db.SaveChangesAsync(cancellationToken);

        await ContestAutoSubmitHelper.SubmitUnsentDraftsAsync(
            contest,
            participant,
            userContext.UserId,
            submissions,
            nowUtc,
            cancellationToken);

        // The participant row lock makes concurrent finish requests serialize. Keep the
        // completion flag and every generated submission in the same database transaction.
        var claimed = await participants.TryClaimCompletionAsync(participant.Id, nowUtc, cancellationToken);
        if (!claimed)
        {
            var latest = await participants.Get().AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == participant.Id && !p.IsDeleted, cancellationToken);
            if (latest?.CompletedAtUtc == null)
                return Error.Conflict(ErrorCodes.Contest.NotAcceptingLiveActivity, "Contest attempt could not be completed. Please retry.");
        }

        await tx.CommitAsync(cancellationToken);
        return true;
    }
}
