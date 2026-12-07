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
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public ResolveContestIntegrityAlertHandler(
        IInstituteContestRepository contests,
        IInstituteContestIntegrityAlertRepository alerts,
        IUserRepository users,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _alerts = alerts;
        _users = users;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestIntegrityAlertDto>> Handle(
        ResolveContestIntegrityAlertCommand request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            _localizer,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;
        var slug = request.Slug.Trim().ToLowerInvariant();

        var contest = await _contests.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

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
