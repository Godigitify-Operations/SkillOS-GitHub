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

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateContestAnnouncement;

public sealed class CreateContestAnnouncementHandler
    : IRequestHandler<CreateContestAnnouncementCommand, ErrorOr<ContestAnnouncementDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestAnnouncementRepository _announcements;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public CreateContestAnnouncementHandler(
        IInstituteContestRepository contests,
        IInstituteContestAnnouncementRepository announcements,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _announcements = announcements;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestAnnouncementDto>> Handle(
        CreateContestAnnouncementCommand request,
        CancellationToken cancellationToken)
    {
        var message = request.Message?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(message))
        {
            return Error.Validation(
                ErrorCodes.Contest.AnnouncementRequired,
                _localizer[ErrorCodes.Contest.AnnouncementRequired]);
        }

        if (message.Length > 1000)
        {
            return Error.Validation(
                ErrorCodes.Contest.AnnouncementTooLong,
                _localizer[ErrorCodes.Contest.AnnouncementTooLong]);
        }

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

        var announcement = new InstituteContestAnnouncement
        {
            Id = Guid.NewGuid(),
            ContestId = contest.Id,
            Message = message,
            SentByUserId = _userContext.UserId,
            SentAtUtc = DateTime.UtcNow,
        };

        await _announcements.AddAsync(announcement, cancellationToken);

        return new ContestAnnouncementDto(
            announcement.Id,
            Message: announcement.Message,
            SentAt: announcement.SentAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture));
    }
}
