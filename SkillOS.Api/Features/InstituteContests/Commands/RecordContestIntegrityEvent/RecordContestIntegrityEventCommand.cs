using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.RecordContestIntegrityEvent;

public sealed record RecordContestIntegrityEventCommand(
    string Slug,
    string Severity,
    string Signal,
    string Detail,
    bool IncrementTabSwitch = true,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<ContestIntegrityAlertDto>>;

public sealed class RecordContestIntegrityEventHandler
    : IRequestHandler<RecordContestIntegrityEventCommand, ErrorOr<ContestIntegrityAlertDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestIntegrityAlertRepository _alerts;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public RecordContestIntegrityEventHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IInstituteContestIntegrityAlertRepository alerts,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _alerts = alerts;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestIntegrityAlertDto>> Handle(
        RecordContestIntegrityEventCommand request,
        CancellationToken cancellationToken)
    {
        var signal = request.Signal?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(signal))
        {
            return Error.Validation(ErrorCodes.Contest.IntegritySignalRequired, _localizer[ErrorCodes.Contest.IntegritySignalRequired]);
        }

        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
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
            requireLive: true,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var (contest, participant) = accessResult.Value;
        var severity = string.Equals(request.Severity?.Trim(), "high", StringComparison.OrdinalIgnoreCase)
            ? "high"
            : "warning";

        var nowUtc = DateTime.UtcNow;
        var alert = new InstituteContestIntegrityAlert
        {
            Id = Guid.NewGuid(),
            ContestId = contest.Id,
            ParticipantId = participant.Id,
            UserId = _userContext.UserId,
            StudentNameSnapshot = participant.StudentNameSnapshot,
            RollNumberSnapshot = participant.RollNumberSnapshot,
            Severity = severity,
            Signal = signal,
            Detail = string.IsNullOrWhiteSpace(request.Detail) ? signal : request.Detail.Trim(),
            DetectedAtUtc = nowUtc,
            IsResolved = false,
        };

        if (request.IncrementTabSwitch)
        {
            participant.TabSwitches += 1;
            participant.IntegrityNote = $"{participant.TabSwitches} {(participant.TabSwitches == 1 ? "switch" : "switches")}";
        }
        participant.LastActiveAtUtc = nowUtc;

        await _alerts.AddAsync(alert, cancellationToken);

        return new ContestIntegrityAlertDto(
            alert.Id,
            DetectedAt: alert.DetectedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            StudentName: alert.StudentNameSnapshot,
            RollNumber: alert.RollNumberSnapshot,
            Severity: alert.Severity,
            Signal: alert.Signal,
            Detail: alert.Detail,
            Resolved: alert.IsResolved);
    }
}
