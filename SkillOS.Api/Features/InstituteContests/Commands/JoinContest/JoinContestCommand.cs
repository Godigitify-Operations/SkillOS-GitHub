using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Commands.JoinContest;

public sealed record JoinContestResultDto(Guid ContestId, Guid ParticipantId, string ContestSlug, DateTime JoinedAtUtc);

public sealed record JoinContestCommand(
    string Slug,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<JoinContestResultDto>>;

public sealed class JoinContestHandler : IRequestHandler<JoinContestCommand, ErrorOr<JoinContestResultDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public JoinContestHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<JoinContestResultDto>> Handle(JoinContestCommand request, CancellationToken cancellationToken)
    {
        var accessResult = await ContestParticipationHelper.ValidateAccessAsync(
            _contests,
            _users,
            _learners,
            _invitations,
            _localizer,
            _userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: false,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var validatedContest = accessResult.Value;
        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(validatedContest, DateTime.UtcNow);
        var isEnrollable = string.Equals(effectiveStatus, "live", StringComparison.OrdinalIgnoreCase)
            || string.Equals(effectiveStatus, "upcoming", StringComparison.OrdinalIgnoreCase);
        if (!isEnrollable)
        {
            return Error.Validation(
                SkillOS.Services.Errors.ErrorCodes.Contest.NotAcceptingLiveActivity,
                _localizer[SkillOS.Services.Errors.ErrorCodes.Contest.NotAcceptingLiveActivity, effectiveStatus]);
        }

        var result = await ContestParticipationHelper.EnsureParticipantAsync(
            _contests,
            _participants,
            _users,
            _learners,
            _invitations,
            _localizer,
            _userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: false,
            cancellationToken);

        if (result.IsError)
        {
            return result.Errors;
        }

        var (contest, participant) = result.Value;

        if (participant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
        {
            var reason = participant.CancellationReason ?? participant.IntegrityNote;
            return Error.Validation(
                SkillOS.Services.Errors.ErrorCodes.Contest.NotAcceptingLiveActivity,
                $"{reason} Please ask an administrator to approve your re-entry.");
        }

        if (participant.CompletedAtUtc.HasValue)
        {
            return Error.Validation(
                SkillOS.Services.Errors.ErrorCodes.Contest.NotAcceptingLiveActivity,
                "You have already completed this contest.");
        }

        if (contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit)
        {
            return Error.Validation(
                SkillOS.Services.Errors.ErrorCodes.Contest.NotAcceptingLiveActivity,
                "Tab switch limit exceeded. Please ask an administrator to approve your re-entry.");
        }

        participant.LastActiveAtUtc = DateTime.UtcNow;
        await _participants.SaveChangesAsync(cancellationToken);

        return new JoinContestResultDto(contest.Id, participant.Id, contest.Slug, participant.JoinedAtUtc);
    }
}
