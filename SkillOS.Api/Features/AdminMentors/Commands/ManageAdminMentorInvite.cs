using System.Security.Cryptography;
using System.Text;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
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
    IStringLocalizer localizer,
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
            return Error.NotFound(ErrorCodes.AdminMentor.InviteNotFound, localizer[ErrorCodes.AdminMentor.InviteNotFound]);
        }

        if (invite.Status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, localizer[ErrorCodes.Institute.InviteAlreadyAccepted]);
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
    ICohortMentorRepository cohortMentors,
    ICohortRepository cohorts,
    IUserRoleRepository userRoles,
    IStringLocalizer localizer)
    : IRequestHandler<RevokeAdminMentorCommand, ErrorOr<Success>>
{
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
            await using var inviteTx = await mentorInvitations.BeginTransactionAsync(cancellationToken);

            invite.Status = InvitationStatus.Revoked;
            invite.IsDeleted = true;
            invite.UpdatedAt = now;

            if (invite.InstructorId.HasValue)
            {
                await courses.Get()
                    .Where(c => c.InstructorId == invite.InstructorId.Value && !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))
                    .ExecuteUpdateAsync(s => s
                        .SetProperty(c => c.InstructorId, SystemInstructors.DefaultSkillOsInstructorId)
                        .SetProperty(c => c.UpdatedAt, now),
                        cancellationToken);
            }

            await mentorInvitations.SaveChangesAsync(cancellationToken);
            await inviteTx.CommitAsync(cancellationToken);
            return Result.Success;
        }

        var instructor = await instructors.Get()
            .AsTracking()
            .FirstOrDefaultAsync(i => i.Id == request.Id && !i.IsDeleted, cancellationToken);

        if (instructor is null)
        {
            return Error.NotFound(ErrorCodes.AdminMentor.MentorNotFound, localizer[ErrorCodes.AdminMentor.MentorNotFound]);
        }

        if (instructor.Id == SystemInstructors.DefaultSkillOsInstructorId)
        {
            return Error.Validation(
                ErrorCodes.AdminMentor.DefaultInstructorProtected,
                localizer[ErrorCodes.AdminMentor.DefaultInstructorProtected]);
        }

        await using var tx = await instructors.BeginTransactionAsync(cancellationToken);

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

        await courses.Get()
            .Where(c => c.InstructorId == instructor.Id && !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))
            .ExecuteUpdateAsync(s => s
                .SetProperty(c => c.InstructorId, SystemInstructors.DefaultSkillOsInstructorId)
                .SetProperty(c => c.UpdatedAt, now),
                cancellationToken);

        var hasBatchAssignments =
            await cohortMentors.Get().AnyAsync(
                cm => cm.InstructorId == instructor.Id && !cm.IsDeleted,
                cancellationToken) ||
            await cohorts.Get().AnyAsync(
                c => c.LeadInstructorId == instructor.Id && !c.IsDeleted,
                cancellationToken);

        var hasProgrammeCourses = await courses.Get().AnyAsync(
            c => c.InstructorId == instructor.Id && !c.IsDeleted && c.ProgrammeCourses.Any(pc => !pc.IsDeleted),
            cancellationToken);

        if (!hasBatchAssignments && !hasProgrammeCourses)
        {
            instructor.IsActive = false;
            instructor.IsDeleted = true;
            instructor.UpdatedAt = now;
        }

        await instructors.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);
        return Result.Success;
    }
}
