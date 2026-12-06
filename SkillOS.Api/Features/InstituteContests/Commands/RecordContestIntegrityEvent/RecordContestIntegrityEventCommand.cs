using System.Globalization;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance;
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
    private readonly ApplicationDbContext _dbContext;
    private readonly UserContext _userContext;

    public RecordContestIntegrityEventHandler(ApplicationDbContext dbContext, UserContext userContext)
    {
        _dbContext = dbContext;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestIntegrityAlertDto>> Handle(
        RecordContestIntegrityEventCommand request,
        CancellationToken cancellationToken)
    {
        var signal = request.Signal?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(signal))
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRequest, "Integrity signal is required.");
        }

        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
            _dbContext,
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

        await _dbContext.InstituteContestIntegrityAlerts.AddAsync(alert, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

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
