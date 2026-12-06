using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestAnnouncements;

public sealed record GetContestAnnouncementsQuery(
    string Slug,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<IReadOnlyList<ContestAnnouncementDto>>>;

public sealed class GetContestAnnouncementsHandler
    : IRequestHandler<GetContestAnnouncementsQuery, ErrorOr<IReadOnlyList<ContestAnnouncementDto>>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserContext _userContext;

    public GetContestAnnouncementsHandler(ApplicationDbContext dbContext, UserContext userContext)
    {
        _dbContext = dbContext;
        _userContext = userContext;
    }

    public async Task<ErrorOr<IReadOnlyList<ContestAnnouncementDto>>> Handle(
        GetContestAnnouncementsQuery request,
        CancellationToken cancellationToken)
    {
        var accessResult = await ContestParticipationHelper.ValidateAccessAsync(
            _dbContext,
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

        var contest = accessResult.Value;

        var rows = await _dbContext.InstituteContestAnnouncements
            .AsNoTracking()
            .Where(a => a.ContestId == contest.Id && !a.IsDeleted)
            .OrderByDescending(a => a.SentAtUtc)
            .Select(a => new ContestAnnouncementDto(
                a.Id,
                a.Message,
                a.SentAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture)))
            .ToListAsync(cancellationToken);

        return rows;
    }
}
