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

        var cancellationSignalKey = ContestStatusRules.GetCancellationSignalKey(signal);
        var signalNamesForCounter = cancellationSignalKey == "tab_change"
            ? new[] { "tab_switch", "visibility_hidden", "window_blur" }
            : new[] { signal };
        var priorSignalCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id
                  && a.ParticipantId == participant.Id
                  && !a.IsDeleted
                  && signalNamesForCounter.Contains(a.Signal.ToLower()),
                cancellationToken);
        var cancelsOnThisSignal = ContestStatusRules.CancellationSignals.ContainsKey(signal)
            && priorSignalCount >= ContestStatusRules.MaxViolationsBeforeCancellation;

        var nowUtc = DateTime.UtcNow;
        var cooldownCutoff = nowUtc.AddSeconds(-ContestStatusRules.GetIntegrityEventCooldownSeconds(signal));

        // Deduplicate rapid repeated browser signals within the cooldown window.
        var recentDuplicate = await _alerts.Get()
            .AsNoTracking()
            .Where(a => a.ContestId == contest.Id
                     && a.ParticipantId == participant.Id
                     && !a.IsDeleted
                     && signalNamesForCounter.Contains(a.Signal.ToLower())
                     && a.DetectedAtUtc >= cooldownCutoff)
            .OrderByDescending(a => a.DetectedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        var autoSubmitTriggered = false;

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

        var alreadyCancelled = participant.State == ContestParticipantState.Cancelled;
        var testCancelled = alreadyCancelled || cancelsOnThisSignal;
        var signalCancellationMessage = cancelsOnThisSignal
            ? _localizer[
                ErrorCodes.Contest.ContestCancelledIntegrityLimit,
                ContestStatusRules.CancellationSignals.GetValueOrDefault(signal, signal),
                ContestStatusRules.MaxViolationsBeforeCancellation].Value
            : null;
        var cancellationReason = alreadyCancelled
            ? (participant.CancellationReason ?? participant.IntegrityNote)
            : signalCancellationMessage;

        if (recentDuplicate is not null)
        {
            if (testCancelled && !alreadyCancelled)
            {
                participant = await _participants.UpdateWithConcurrencyRetryAsync(
                    participant.Id,
                    current =>
                    {
                        if (current.State == ContestParticipantState.Cancelled)
                        {
                            return;
                        }

                        var reason = cancellationReason
                            ?? _localizer[
                                ErrorCodes.Contest.ContestCancelledIntegrityLimit,
                                signal,
                                ContestStatusRules.MaxViolationsBeforeCancellation].Value;
                        current.State = ContestParticipantState.Cancelled;
                        current.CancelledAtUtc = nowUtc;
                        current.CancellationReason = reason;
                        current.IntegrityNote = reason;
                    },
                    cancellationToken);
            }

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
            && !testCancelled
            && !(contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit);
        var draftsToSync = canSyncDrafts && request.Drafts is { Count: > 0 }
            ? ContestAutoSubmitHelper.SerializeDrafts(request.Drafts)
            : null;

        var alertCount = await _alerts.Get()
            .AsNoTracking()
            .CountAsync(
                a => a.ContestId == contest.Id && a.ParticipantId == participant.Id && !a.IsDeleted,
                cancellationToken);
        if (alertCount >= ContestStatusRules.MaxIntegrityAlertsPerParticipant)
        {
            participant = await _participants.UpdateWithConcurrencyRetryAsync(
                participant.Id,
                current =>
                {
                    if (incrementTabSwitch)
                    {
                        current.TabSwitches += 1;
                    }
                    current.LastActiveAtUtc = nowUtc;
                },
                cancellationToken);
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

        var signalCancellationReason = _localizer[
            ErrorCodes.Contest.ContestCancelledIntegrityLimit,
            ContestStatusRules.CancellationSignals.GetValueOrDefault(signal, signal),
            ContestStatusRules.MaxViolationsBeforeCancellation].Value;
        var finalTestCancelled = false;
        participant = await _participants.UpdateWithConcurrencyRetryAsync(
            participant.Id,
            current =>
            {
                var currentAlreadyCancelled = current.State == ContestParticipantState.Cancelled;

                if (incrementTabSwitch)
                {
                    current.TabSwitches += 1;
                    if (!currentAlreadyCancelled && !cancelsOnThisSignal)
                    {
                        current.IntegrityNote = $"{current.TabSwitches} {(current.TabSwitches == 1 ? "switch" : "switches")}";
                    }
                }

                current.LastActiveAtUtc = nowUtc;
                if (draftsToSync is not null && !current.CompletedAtUtc.HasValue && !currentAlreadyCancelled)
                {
                    current.DraftsJson = draftsToSync;
                }

                finalTestCancelled = currentAlreadyCancelled || cancelsOnThisSignal;
                if (finalTestCancelled)
                {
                    cancellationReason = currentAlreadyCancelled
                        ? (current.CancellationReason ?? current.IntegrityNote)
                        : signalCancellationReason;
                    if (!currentAlreadyCancelled)
                    {
                        current.State = ContestParticipantState.Cancelled;
                        current.CancelledAtUtc = nowUtc;
                        current.CancellationReason = cancellationReason;
                        current.IntegrityNote = cancellationReason;
                    }
                }

                if (autoSubmitTriggered && !current.CompletedAtUtc.HasValue && !finalTestCancelled)
                {
                    current.CompletedAtUtc = nowUtc;
                }
            },
            cancellationToken);

        testCancelled = finalTestCancelled;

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
