using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.ResolveContestIntegrityAlert;

public sealed class ResolveContestIntegrityAlertHandler
    : IRequestHandler<ResolveContestIntegrityAlertCommand, ErrorOr<ContestIntegrityAlertDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IUserRepository _users;
    private readonly UserContext _userContext;

    public ResolveContestIntegrityAlertHandler(
        ApplicationDbContext dbContext,
        IUserRepository users,
        UserContext userContext)
    {
        _dbContext = dbContext;
        _users = users;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestIntegrityAlertDto>> Handle(
        ResolveContestIntegrityAlertCommand request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;
        var slug = request.Slug.Trim().ToLowerInvariant();

        var contest = await _dbContext.InstituteContests
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Contest not found.");
        }

        var alert = await _dbContext.InstituteContestIntegrityAlerts
            .FirstOrDefaultAsync(
                a => a.Id == request.AlertId && a.ContestId == contest.Id && !a.IsDeleted,
                cancellationToken);

        if (alert is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Integrity alert not found.");
        }

        var nextResolved = request.Resolved ?? !alert.IsResolved;
        alert.IsResolved = nextResolved;
        alert.ResolvedAtUtc = nextResolved ? DateTime.UtcNow : null;
        alert.ResolvedByUserId = nextResolved ? _userContext.UserId : null;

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
