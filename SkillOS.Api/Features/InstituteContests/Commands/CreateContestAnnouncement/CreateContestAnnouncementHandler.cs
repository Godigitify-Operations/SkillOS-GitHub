using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateContestAnnouncement;

public sealed class CreateContestAnnouncementHandler
    : IRequestHandler<CreateContestAnnouncementCommand, ErrorOr<ContestAnnouncementDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IUserRepository _users;
    private readonly UserContext _userContext;

    public CreateContestAnnouncementHandler(
        ApplicationDbContext dbContext,
        IUserRepository users,
        UserContext userContext)
    {
        _dbContext = dbContext;
        _users = users;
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
                ErrorCodes.Validation.InvalidRequest,
                "Announcement message is required.");
        }

        if (message.Length > 1000)
        {
            return Error.Validation(
                ErrorCodes.Validation.InvalidRequest,
                "Announcement message must not exceed 1000 characters.");
        }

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

        var announcement = new InstituteContestAnnouncement
        {
            Id = Guid.NewGuid(),
            ContestId = contest.Id,
            Message = message,
            SentByUserId = _userContext.UserId,
            SentAtUtc = DateTime.UtcNow,
        };

        await _dbContext.InstituteContestAnnouncements.AddAsync(announcement, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new ContestAnnouncementDto(
            announcement.Id,
            Message: announcement.Message,
            SentAt: announcement.SentAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture));
    }
}
