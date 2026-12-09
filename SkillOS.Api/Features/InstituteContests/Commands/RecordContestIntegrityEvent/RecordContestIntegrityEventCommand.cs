using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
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
    string Signal,
    string Detail,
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
        var (severity, incrementTabSwitch) = ContestStatusRules.ResolveIntegrityPolicy(signal);

        var nowUtc = DateTime.UtcNow;
        var cooldownCutoff = nowUtc.AddSeconds(-ContestStatusRules.IntegrityEventCooldownSeconds);

        // Deduplicate rapid repeated browser signals within the cooldown window.
        var recentDuplicate = await _alerts.Get()
            .AsNoTracking()
            .Where(a => a.ContestId == contest.Id
                     && a.ParticipantId == participant.Id
                     && !a.IsDeleted
                     && a.Signal == signal
                     && a.DetectedAtUtc >= cooldownCutoff)
            .OrderByDescending(a => a.DetectedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        if (recentDuplicate is not null)
        {
            return new ContestIntegrityAlertDto(
                recentDuplicate.Id,
                DetectedAt: recentDuplicate.DetectedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
                StudentName: recentDuplicate.StudentNameSnapshot,
                RollNumber: recentDuplicate.RollNumberSnapshot,
                Severity: recentDuplicate.Severity,
                Signal: recentDuplicate.Signal,
                Detail: recentDuplicate.Detail,
                Resolved: recentDuplicate.IsResolved);
        }

        if (incrementTabSwitch)
        {
            participant.TabSwitches += 1;
            participant.IntegrityNote = $"{participant.TabSwitches} {(participant.TabSwitches == 1 ? "switch" : "switches")}";
        }
        participant.LastActiveAtUtc = nowUtc;
        await _participants.UpdateAsync(participant, cancellationToken);

        var alertCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id && a.ParticipantId == participant.Id && !a.IsDeleted,
                cancellationToken);
        if (alertCount >= ContestStatusRules.MaxIntegrityAlertsPerParticipant)
        {
            return Error.Validation(
                ErrorCodes.Contest.IntegrityEventLimitReached,
                _localizer[ErrorCodes.Contest.IntegrityEventLimitReached]);
        }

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
