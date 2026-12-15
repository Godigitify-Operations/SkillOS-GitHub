using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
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

        var claimed = await participants.TryClaimCompletionAsync(participant.Id, nowUtc, cancellationToken);
        if (!claimed)
        {
            var latest = await participants.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == participant.Id && !p.IsDeleted, cancellationToken);
            if (latest?.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
            {
                return Error.Validation(
                    ErrorCodes.Contest.NotAcceptingLiveActivity,
                    latest.CancellationReason ?? latest.IntegrityNote);
            }

            return true;
        }

        if (request.Drafts is { Count: > 0 })
        {
            var serialized = ContestAutoSubmitHelper.SerializeDrafts(request.Drafts);
            if (serialized is not null)
            {
                participant.DraftsJson = serialized;
            }
        }

        await ContestAutoSubmitHelper.SubmitUnsentDraftsAsync(
            contest,
            participant,
            userContext.UserId,
            submissions,
            nowUtc,
            cancellationToken);

        return true;
    }
}
