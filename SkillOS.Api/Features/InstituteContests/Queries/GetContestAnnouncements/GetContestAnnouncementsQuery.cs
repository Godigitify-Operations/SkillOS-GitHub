using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestAnnouncements;

public sealed record GetContestAnnouncementsQuery(
    string Slug,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<IReadOnlyList<ContestAnnouncementDto>>>;

public sealed class GetContestAnnouncementsHandler
    : IRequestHandler<GetContestAnnouncementsQuery, ErrorOr<IReadOnlyList<ContestAnnouncementDto>>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestAnnouncementRepository _announcements;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestAnnouncementsHandler(
        IInstituteContestRepository contests,
        IInstituteContestAnnouncementRepository announcements,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _announcements = announcements;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<IReadOnlyList<ContestAnnouncementDto>>> Handle(
        GetContestAnnouncementsQuery request,
        CancellationToken cancellationToken)
    {
        var accessResult = await ContestParticipationHelper.ValidateAccessAsync(
            _contests,
            _users,
            _learners,
            _invitations,
            _localizer,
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

        var rows = await _announcements.Get()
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
