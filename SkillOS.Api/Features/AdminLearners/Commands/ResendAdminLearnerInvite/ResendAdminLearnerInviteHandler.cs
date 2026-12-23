using System.Security.Cryptography;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.AdminLearners.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Commands.ResendAdminLearnerInvite;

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
            return Error.NotFound(
                ErrorCodes.AdminLearner.InviteNotFound,
                localizer[ErrorCodes.AdminLearner.InviteNotFound]);
        }

        if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
        {
            return forbidden;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(invite.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
        {
            return Error.NotFound(
                ErrorCodes.AdminLearner.InviteNotFound,
                localizer[ErrorCodes.AdminLearner.InviteNotFound]);
        }

        if (invite.Status == InvitationStatus.Accepted)
        {
            return Error.Conflict(
                ErrorCodes.AdminLearner.InviteAlreadyAccepted,
                localizer[ErrorCodes.AdminLearner.InviteAlreadyAccepted]);
        }

        if (invite.Status == InvitationStatus.Revoked)
        {
            return Error.Conflict(
                ErrorCodes.AdminLearner.InviteAlreadyRevoked,
                localizer[ErrorCodes.AdminLearner.InviteAlreadyRevoked]);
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
