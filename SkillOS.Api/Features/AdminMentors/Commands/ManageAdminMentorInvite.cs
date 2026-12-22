using System.Security.Cryptography;
using System.Text;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.AdminMentors.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminMentors.Commands;

public sealed record ResendAdminMentorInviteCommand(Guid Id) : IRequest<ErrorOr<InviteSkillOsMentorResultDto>>;

public sealed class ResendAdminMentorInviteHandler(
    IMentorInvitationRepository mentorInvitations,
    AppConfiguration configuration,
    IServiceScopeFactory serviceScopeFactory,
    ILogger<ResendAdminMentorInviteHandler> logger)
    : IRequestHandler<ResendAdminMentorInviteCommand, ErrorOr<InviteSkillOsMentorResultDto>>
{
    public async Task<ErrorOr<InviteSkillOsMentorResultDto>> Handle(
        ResendAdminMentorInviteCommand request,
        CancellationToken cancellationToken)
    {
        var invite = await mentorInvitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(
                mi => mi.Id == request.Id && !mi.CohortId.HasValue && !mi.UniversityId.HasValue && !mi.IsDeleted,
                cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Mentor invitation not found.");
        }

        if (invite.Status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, "Mentor invitation has already been accepted.");
        }

        var now = DateTime.UtcNow;
        var rawTokenBytes = RandomNumberGenerator.GetBytes(32);
        var rawToken = Convert.ToBase64String(rawTokenBytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
        var lookupHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();
        var baseUrl = !string.IsNullOrWhiteSpace(configuration.SiteUrl)
            ? configuration.SiteUrl.TrimEnd('/')
            : (configuration.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");
        var activationUrl = $"{baseUrl}/activate?token={Uri.EscapeDataString(rawToken)}";

        invite.InvitationTokenHash = lookupHash;
        invite.Status = InvitationStatus.Pending;
        invite.ExpiresAt = now.AddDays(7);
        invite.UpdatedAt = now;
        await mentorInvitations.SaveChangesAsync(cancellationToken);

        var email = invite.Email;
        var fullName = invite.FullName ?? invite.Email;
        SkillOsMentorInviteHelper.DispatchInviteEmail(
            new SkillOsMentorInviteHelper.InviteEmailJob(
                email,
                fullName,
                "SkillOS",
                activationUrl),
            serviceScopeFactory,
            logger);

        return new InviteSkillOsMentorResultDto(
            invite.Id,
            invite.Email,
            invite.FullName,
            "Pending",
            activationUrl,
            invite.ExpiresAt);
    }
}

public sealed record RevokeAdminMentorCommand(Guid Id) : IRequest<ErrorOr<Success>>;

public sealed class RevokeAdminMentorHandler(
    IMentorInvitationRepository mentorInvitations,
    IInstructorRepository instructors,
    ICourseDetailRepository courses,
    IUserRoleRepository userRoles)
    : IRequestHandler<RevokeAdminMentorCommand, ErrorOr<Success>>
{
    private static readonly Guid DefaultSkillOsInstructorId = Guid.Parse("9e1a6c20-4b7d-4e3a-9f12-200000000002");

    public async Task<ErrorOr<Success>> Handle(
        RevokeAdminMentorCommand request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var invite = await mentorInvitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(
                mi => mi.Id == request.Id && !mi.CohortId.HasValue && !mi.UniversityId.HasValue && !mi.IsDeleted,
                cancellationToken);

        if (invite is not null)
        {
            invite.Status = InvitationStatus.Revoked;
            invite.IsDeleted = true;
            invite.UpdatedAt = now;

            if (invite.InstructorId.HasValue)
            {
                await courses.Get()
                    .Where(c => c.InstructorId == invite.InstructorId.Value && !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))
                    .ExecuteUpdateAsync(s => s
                        .SetProperty(c => c.InstructorId, DefaultSkillOsInstructorId)
                        .SetProperty(c => c.UpdatedAt, now),
                        cancellationToken);
            }

            await mentorInvitations.SaveChangesAsync(cancellationToken);
            return Result.Success;
        }

        var instructor = await instructors.Get()
            .AsTracking()
            .FirstOrDefaultAsync(i => i.Id == request.Id && !i.IsDeleted, cancellationToken);

        if (instructor is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Mentor not found.");
        }

        if (instructor.UserId.HasValue)
        {
            var mentorRole = await userRoles.Get()
                .AsTracking()
                .FirstOrDefaultAsync(
                    ur => ur.UserId == instructor.UserId.Value && ur.RoleId == SystemRoles.SkillOSMentor && !ur.IsDeleted,
                    cancellationToken);

            if (mentorRole is not null)
            {
                mentorRole.IsActive = false;
                mentorRole.IsDeleted = true;
                mentorRole.UpdatedAt = now;
            }
        }

        instructor.IsActive = false;
        instructor.IsDeleted = true;
        instructor.UpdatedAt = now;

        await courses.Get()
            .Where(c => c.InstructorId == instructor.Id && !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))
            .ExecuteUpdateAsync(s => s
                .SetProperty(c => c.InstructorId, DefaultSkillOsInstructorId)
                .SetProperty(c => c.UpdatedAt, now),
                cancellationToken);

        await instructors.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}
