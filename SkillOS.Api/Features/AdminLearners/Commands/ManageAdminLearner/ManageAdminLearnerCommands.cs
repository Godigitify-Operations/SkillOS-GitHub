using System.Security.Cryptography;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Commands.ManageAdminLearner;

public sealed record ResendAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record RevokeAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record RemoveAdminLearnerCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record UpdateAdminLearnerRollNumberCommand(Guid Id, string? RollNumber) : IRequest<ErrorOr<Success>>;

internal static class AdminLearnerTenantGuard
{
    public static Error? CheckUniversityAccess(
        InstituteTenantContext tenant,
        Guid? targetUniversityId,
        IStringLocalizer localizer)
    {
        if (!tenant.IsSuperAdmin && targetUniversityId != tenant.UniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        return null;
    }
}

public sealed class ResendAdminLearnerInviteHandler(
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer,
    AppConfiguration configuration,
    IServiceScopeFactory serviceScopeFactory,
    ILogger<ResendAdminLearnerInviteHandler> logger)
    : IRequestHandler<ResendAdminLearnerInviteCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        ResendAdminLearnerInviteCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .Include(si => si.University)
            .Include(si => si.Cohort)
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
        {
            return forbidden;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(invite.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        if (invite.Status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Validation.InvalidRequest, "Student invitation has already been accepted.");
        }

        var now = DateTime.UtcNow;
        var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        var lookupHash = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();

        var baseUrl = !string.IsNullOrWhiteSpace(configuration.SiteUrl)
            ? configuration.SiteUrl.TrimEnd('/')
            : (configuration.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");
        var activationUrl = $"{baseUrl}/activate?token={rawToken}";

        invite.InvitationTokenHash = lookupHash;
        invite.InvitationTokenSalt = string.Empty;
        invite.Status = InvitationStatus.Pending;
        invite.ExpiresAt = now.AddDays(7);
        invite.InvitedByUserId = userContext.UserId != Guid.Empty ? userContext.UserId : invite.InvitedByUserId;
        invite.UpdatedAt = now;

        await invitations.SaveChangesAsync(cancellationToken);

        var universityName = invite.University?.Name ?? "SkillOS";
        var batchName = invite.BatchName ?? invite.Cohort?.Name ?? "General";
        var email = invite.Email;
        var fullName = invite.FullName;
        var semester = invite.Semester;

        _ = Task.Run(async () =>
        {
            using var scope = serviceScopeFactory.CreateScope();
            var templateService = scope.ServiceProvider.GetRequiredService<INotificationTemplateService>();
            var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

            try
            {
                var values = new Dictionary<string, object>
                {
                    ["StudentName"] = fullName ?? "Student",
                    ["UniversityName"] = universityName,
                    ["BatchName"] = semester.HasValue ? $"{batchName} · Semester {semester}" : batchName,
                    ["Semester"] = semester?.ToString() ?? string.Empty,
                    ["ActivationLink"] = activationUrl,
                };

                var rendered = await templateService.RenderForChannelsAsync(
                    NotificationTemplateKeys.StudentInvitation,
                    NotificationChannelFlags.Email,
                    values,
                    CancellationToken.None);

                if (rendered.TryGetValue(NotificationChannel.Email, out var emailTemplate) &&
                    !string.IsNullOrWhiteSpace(emailTemplate.Content))
                {
                    await emailSender.SendAsync(
                        email,
                        fullName,
                        emailTemplate.Subject ?? $"Invitation to join {universityName} on SkillOS",
                        emailTemplate.Content,
                        cancellationToken: CancellationToken.None);
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed to resend invitation email to {Email}", email);
            }
        });

        return Result.Success;
    }
}

public sealed class RevokeAdminLearnerInviteHandler(
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<RevokeAdminLearnerInviteCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RevokeAdminLearnerInviteCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
        {
            return forbidden;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(invite.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        invite.Status = InvitationStatus.Revoked;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}

public sealed class RemoveAdminLearnerHandler(
    ILearnerRepository learners,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer,
    ICohortMemberRepository cohortMembers,
    IStudentInvitationRepository invitations)
    : IRequestHandler<RemoveAdminLearnerCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RemoveAdminLearnerCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(tenantResult.Value.UniversityId, cancellationToken);
        var now = DateTime.UtcNow;

        var learner = await learners.Get()
            .AsTracking()
            .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

        if (learner is not null)
        {
            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, learner.UniversityId, localizer) is { } forbidden)
            {
                return forbidden;
            }

            if (batchScope.IsBatchScoped)
            {
                var inAssignedBatch =
                    (learner.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(learner.CohortId.Value)) ||
                    await cohortMembers.Get().AnyAsync(
                        m => m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active &&
                             batchScope.AssignedCohortIds.Contains(m.CohortId),
                        cancellationToken);
                if (!inAssignedBatch)
                {
                    return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
                }
            }

            await using var tx = await learners.BeginTransactionAsync(cancellationToken);

            learner.IsDeleted = true;
            learner.IsActive = false;
            learner.CohortId = null;
            learner.UpdatedAt = now;

            var activeMemberships = await cohortMembers.Get()
                .AsTracking()
                .Where(m => m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active)
                .ToListAsync(cancellationToken);

            foreach (var membership in activeMemberships)
            {
                membership.Status = CohortMemberStatus.Withdrawn;
                membership.IsActive = false;
                membership.LeftAt = now;
                membership.LeftReason = "Removed by administrator";
                membership.UpdatedAt = now;
            }

            var user = await users.Get()
                .AsTracking()
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Id == learner.UserId && !u.IsDeleted, cancellationToken);

            if (user is not null)
            {
                var hasNonLearnerRole = user.UserRoles.Any(r => !r.IsDeleted && r.IsActive && r.RoleId != SystemRoles.Learner);
                if (!hasNonLearnerRole)
                {
                    user.IsActive = false;
                    user.IsDeleted = true;
                    user.RefreshToken = null;
                    user.RefreshTokenExpiresAt = null;
                    user.TokensRevokedBefore = now;
                    user.UpdatedAt = now;
                }

                var normalizedEmail = user.Email?.Trim().ToLowerInvariant();
                if (!string.IsNullOrWhiteSpace(normalizedEmail))
                {
                    var matchingInvites = await invitations.Get()
                        .AsTracking()
                        .Where(si => !si.IsDeleted
                                  && si.UniversityId == learner.UniversityId
                                  && si.Email.ToLower() == normalizedEmail)
                        .ToListAsync(cancellationToken);

                    foreach (var matchingInvite in matchingInvites)
                    {
                        matchingInvite.IsDeleted = true;
                        matchingInvite.Status = InvitationStatus.Revoked;
                        matchingInvite.UpdatedAt = now;
                    }
                }
            }

            await learners.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);
            return Result.Success;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is not null)
        {
            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
            {
                return forbidden;
            }

            if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
            {
                return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
            }

            invite.IsDeleted = true;
            invite.Status = InvitationStatus.Revoked;
            invite.UpdatedAt = now;
            await invitations.SaveChangesAsync(cancellationToken);
            return Result.Success;
        }

        return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
    }
}

public sealed class UpdateAdminLearnerRollNumberHandler(
    ILearnerRepository learners,
    ICohortMemberRepository cohortMembers,
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<UpdateAdminLearnerRollNumberCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        UpdateAdminLearnerRollNumberCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(tenantResult.Value.UniversityId, cancellationToken);

        var trimmedRoll = string.IsNullOrWhiteSpace(request.RollNumber)
            ? null
            : request.RollNumber.Trim();

        if (trimmedRoll is not null && trimmedRoll.Length > 100)
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRange, "Roll number must be 100 characters or fewer.");
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is not null &&
            AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } inviteForbidden)
        {
            return inviteForbidden;
        }

        if (invite is not null && batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
        }

        if (invite is null)
        {
            var learner = await learners.Get()
                .AsNoTracking()
                .Include(l => l.User)
                .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

            if (learner is null)
            {
                return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
            }

            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, learner.UniversityId, localizer) is { } learnerForbidden)
            {
                return learnerForbidden;
            }

            if (batchScope.IsBatchScoped)
            {
                var inAssignedBatch =
                    (learner.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(learner.CohortId.Value)) ||
                    await cohortMembers.Get().AnyAsync(
                        m => m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active &&
                             batchScope.AssignedCohortIds.Contains(m.CohortId),
                        cancellationToken);
                if (!inAssignedBatch)
                {
                    return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
                }
            }

            var email = learner.User?.Email?.ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(email))
            {
                invite = await invitations.Get()
                    .AsTracking()
                    .Where(si => !si.IsDeleted
                              && si.UniversityId == learner.UniversityId
                              && si.Email.ToLower() == email)
                    .OrderByDescending(si => si.AcceptedAt ?? si.CreatedAt)
                    .FirstOrDefaultAsync(cancellationToken);
            }

            if (invite is null)
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    "Roll number can only be assigned to institute-invited students.");
            }
        }

        invite.RollNumber = trimmedRoll;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}
