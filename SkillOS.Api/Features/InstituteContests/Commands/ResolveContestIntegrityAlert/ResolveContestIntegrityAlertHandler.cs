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
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public ResolveContestIntegrityAlertHandler(
        IInstituteContestRepository contests,
        IInstituteContestIntegrityAlertRepository alerts,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _alerts = alerts;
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
            .FirstOrDefaultAsync(
                a => a.Id == request.AlertId && a.ContestId == contest.Id && !a.IsDeleted,
                cancellationToken);

        if (alert is null)
        {
            return Error.NotFound(ErrorCodes.Contest.IntegrityAlertNotFound, _localizer[ErrorCodes.Contest.IntegrityAlertNotFound]);
        }

        var nextResolved = request.Resolved ?? !alert.IsResolved;
        alert.IsResolved = nextResolved;
        alert.ResolvedAtUtc = nextResolved ? DateTime.UtcNow : null;
        alert.ResolvedByUserId = nextResolved ? _userContext.UserId : null;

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
