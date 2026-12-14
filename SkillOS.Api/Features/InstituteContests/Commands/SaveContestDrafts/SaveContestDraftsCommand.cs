using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.SaveContestDrafts;

public sealed record SaveContestDraftsCommand(
    string Slug,
    IReadOnlyDictionary<string, string> Drafts,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<bool>>;

public sealed class SaveContestDraftsHandler(
    IInstituteContestRepository contests,
    IInstituteContestParticipantRepository participants,
    IUserRepository users,
    ILearnerRepository learners,
    IStudentInvitationRepository invitations,
    IStringLocalizer localizer,
    UserContext userContext)
    : IRequestHandler<SaveContestDraftsCommand, ErrorOr<bool>>
{
    public async Task<ErrorOr<bool>> Handle(SaveContestDraftsCommand request, CancellationToken cancellationToken)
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
            requireLive: true,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var (contest, participant) = accessResult.Value;

        if (participant.CompletedAtUtc.HasValue)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                "This contest attempt has already been completed.");
        }

        if (!string.IsNullOrEmpty(participant.IntegrityNote) &&
            participant.IntegrityNote.StartsWith("Test cancelled", StringComparison.OrdinalIgnoreCase))
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                participant.IntegrityNote);
        }

        if (contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                "Tab switch limit exceeded. Draft saving is locked until an administrator approves re-entry.");
        }

        var serialized = ContestAutoSubmitHelper.SerializeDrafts(request.Drafts);
        if (request.Drafts.Count > 0 && serialized is null)
        {
            return Error.Validation(
                ErrorCodes.Contest.SourceTooLarge,
                localizer[ErrorCodes.Contest.SourceTooLarge]);
        }

        participant.DraftsJson = serialized;
        participant.LastActiveAtUtc = DateTime.UtcNow;
        await participants.UpdateAsync(participant, cancellationToken);
        return true;
    }
}
