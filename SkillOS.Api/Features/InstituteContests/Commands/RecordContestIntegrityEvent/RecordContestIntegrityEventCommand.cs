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
    string? InviteKey = null,
    IReadOnlyDictionary<string, string>? Drafts = null) : IRequest<ErrorOr<ContestIntegrityAlertDto>>;

public sealed class RecordContestIntegrityEventHandler
    : IRequestHandler<RecordContestIntegrityEventCommand, ErrorOr<ContestIntegrityAlertDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IInstituteContestIntegrityAlertRepository _alerts;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public RecordContestIntegrityEventHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IInstituteContestSubmissionRepository submissions,
        IInstituteContestIntegrityAlertRepository alerts,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _submissions = submissions;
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
        var signal = (request.Signal?.Trim() ?? string.Empty).ToLowerInvariant();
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

        var autoSubmitTriggered = contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit;

        var audioAlertsCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id
                  && a.ParticipantId == participant.Id
                  && !a.IsDeleted
                  && !a.IsResolved
                  && a.Signal.ToLower() == "speech_detected",
                cancellationToken);
        var multiFaceAlertsCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id
                  && a.ParticipantId == participant.Id
                  && !a.IsDeleted
                  && !a.IsResolved
                  && a.Signal.ToLower() == "multiple_faces_detected",
                cancellationToken);

        var alreadyCancelled = participant.IntegrityNote.StartsWith("Test cancelled", StringComparison.OrdinalIgnoreCase);
        var testCancelled = alreadyCancelled
            || audioAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations
            || multiFaceAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations;
        var cancellationReason = alreadyCancelled
            ? participant.IntegrityNote
            : audioAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations
                ? "Test cancelled: audio/speech detected more than 2 times."
                : multiFaceAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations
                    ? "Test cancelled: multiple faces detected more than 2 times."
                    : null;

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
                Resolved: recentDuplicate.IsResolved,
                TabSwitches: participant.TabSwitches,
                TabSwitchLimit: contest.TabSwitchLimit,
                AutoSubmitTriggered: autoSubmitTriggered,
                AudioAlertsCount: audioAlertsCount,
                MultiFaceAlertsCount: multiFaceAlertsCount,
                TestCancelled: testCancelled,
                CancellationReason: cancellationReason);
        }

        var canSyncDrafts = !participant.CompletedAtUtc.HasValue
            && !alreadyCancelled
            && !(contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit);
        if (canSyncDrafts && request.Drafts is { Count: > 0 })
        {
            var serializedDrafts = ContestAutoSubmitHelper.SerializeDrafts(request.Drafts);
            if (serializedDrafts is not null)
            {
                participant.DraftsJson = serializedDrafts;
            }
        }

        if (incrementTabSwitch)
        {
            participant.TabSwitches += 1;
            if (!alreadyCancelled)
            {
                participant.IntegrityNote = $"{participant.TabSwitches} {(participant.TabSwitches == 1 ? "switch" : "switches")}";
            }
            autoSubmitTriggered = contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit;
        }
        participant.LastActiveAtUtc = nowUtc;

        var alertCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id && a.ParticipantId == participant.Id && !a.IsDeleted,
                cancellationToken);
        if (alertCount >= ContestStatusRules.MaxIntegrityAlertsPerParticipant)
        {
            await _participants.UpdateAsync(participant, cancellationToken);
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

        if (string.Equals(signal, "speech_detected", StringComparison.OrdinalIgnoreCase))
        {
            audioAlertsCount += 1;
        }
        else if (string.Equals(signal, "multiple_faces_detected", StringComparison.OrdinalIgnoreCase))
        {
            multiFaceAlertsCount += 1;
        }

        testCancelled = alreadyCancelled
            || audioAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations
            || multiFaceAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations;

        if (testCancelled)
        {
            cancellationReason ??= audioAlertsCount > ContestStatusRules.MaxAudioOrMultiFaceViolations
                ? "Test cancelled: audio/speech detected more than 2 times."
                : "Test cancelled: multiple faces detected more than 2 times.";
            participant.IntegrityNote = cancellationReason;
        }
        else if (autoSubmitTriggered && !participant.CompletedAtUtc.HasValue)
        {
            await ContestAutoSubmitHelper.SubmitUnsentDraftsAsync(
                contest,
                participant,
                _userContext.UserId,
                _submissions,
                nowUtc,
                cancellationToken);
            participant.CompletedAtUtc = nowUtc;
        }

        await _participants.UpdateAsync(participant, cancellationToken);

        return new ContestIntegrityAlertDto(
            alert.Id,
            DetectedAt: alert.DetectedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            StudentName: alert.StudentNameSnapshot,
            RollNumber: alert.RollNumberSnapshot,
            Severity: alert.Severity,
            Signal: alert.Signal,
            Detail: alert.Detail,
            Resolved: alert.IsResolved,
            TabSwitches: participant.TabSwitches,
            TabSwitchLimit: contest.TabSwitchLimit,
            AutoSubmitTriggered: autoSubmitTriggered,
            AudioAlertsCount: audioAlertsCount,
            MultiFaceAlertsCount: multiFaceAlertsCount,
            TestCancelled: testCancelled,
            CancellationReason: cancellationReason);
    }
}
