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
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public CreateContestAnnouncementHandler(
        IInstituteContestRepository contests,
        IInstituteContestAnnouncementRepository announcements,
        IUserRepository users,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _announcements = announcements;
        _users = users;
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
