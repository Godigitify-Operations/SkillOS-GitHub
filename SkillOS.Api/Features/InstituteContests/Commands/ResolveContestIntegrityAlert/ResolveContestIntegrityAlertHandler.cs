using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.ResolveContestIntegrityAlert;

public sealed class ResolveContestIntegrityAlertHandler
    : IRequestHandler<ResolveContestIntegrityAlertCommand, ErrorOr<ContestIntegrityAlertDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestIntegrityAlertRepository _alerts;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public ResolveContestIntegrityAlertHandler(
        IInstituteContestRepository contests,
        IInstituteContestIntegrityAlertRepository alerts,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _alerts = alerts;
        _participants = participants;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestIntegrityAlertDto>> Handle(
        ResolveContestIntegrityAlertCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteContestTenantHelper.ResolveTenantContextAsync(
            _userContext,
            _users,
            _userRoles,
            _localizer,
            cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var contestResult = await InstituteContestTenantHelper.ResolveAdminContestAsync(
            _contests.Get().AsNoTracking(),
            tenant,
            request.Slug,
            request.ContestId,
            _localizer,
            cancellationToken);

        if (contestResult.IsError)
        {
            return contestResult.Errors;
        }

        var contest = contestResult.Value;

        var alert = await _alerts.Get()
            .AsTracking()
            .FirstOrDefaultAsync(
                a => a.Id == request.AlertId && a.ContestId == contest.Id && !a.IsDeleted,
                cancellationToken);

        if (alert is null)
        {
            return Error.NotFound(ErrorCodes.Contest.IntegrityAlertNotFound, _localizer[ErrorCodes.Contest.IntegrityAlertNotFound]);
        }

        var nextResolved = request.Approved.HasValue ? true : (request.Resolved ?? !alert.IsResolved);
        var nowUtc = DateTime.UtcNow;
        alert.IsResolved = nextResolved;
        alert.ResolvedAtUtc = nextResolved ? nowUtc : null;
        alert.ResolvedByUserId = nextResolved ? _userContext.UserId : null;

        if (nextResolved)
        {
            var participant = await _participants.Get()
                .AsTracking()
                .FirstOrDefaultAsync(
                    p => p.Id == alert.ParticipantId && p.ContestId == contest.Id && !p.IsDeleted,
                    cancellationToken);

            var isCancelled = participant is not null
                && participant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled;
            var hitTabLimit = participant is not null
                && contest.TabSwitchLimit > 0
                && participant.TabSwitches >= contest.TabSwitchLimit;
            var isBlocked = isCancelled || hitTabLimit;

            if (participant is not null && (request.Approved.HasValue || isCancelled))
            {
                var otherUnresolvedAlerts = await _alerts.Get()
                    .AsTracking()
                    .Where(a => a.ContestId == contest.Id
                        && a.ParticipantId == participant.Id
                        && a.Id != alert.Id
                        && !a.IsDeleted
                        && !a.IsResolved)
                    .ToListAsync(cancellationToken);

                foreach (var other in otherUnresolvedAlerts)
                {
                    other.IsResolved = true;
                    other.ResolvedAtUtc = nowUtc;
                    other.ResolvedByUserId = _userContext.UserId;
                }

                if (request.Approved != false && isBlocked)
                {
                    participant.TabSwitches = 0;
                    participant.CompletedAtUtc = null;
                    participant.State = SkillOS.Domain.InstituteContests.ContestParticipantState.Approved;
                    participant.CancelledAtUtc = null;
                    participant.CancellationReason = null;
                    participant.IntegrityNote = "Approved by admin";
                }
            }
        }

        await _alerts.SaveChangesAsync(cancellationToken);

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
