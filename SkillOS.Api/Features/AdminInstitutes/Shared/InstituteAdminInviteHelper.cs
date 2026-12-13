using System.Security.Cryptography;
using System.Text;
using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>
/// Everything create, invite and resend share: staging an invitation, the token, the link and the
/// email. Callers own the transaction and call <see cref="DispatchEmails"/> only after committing, so
/// an email never goes out for a row that rolled back.
/// </summary>
public static class InstituteAdminInviteHelper
{
    public const string RoleLabel = "Institute Administrator";
    public const int DefaultExpiryDays = 7;
    public static readonly int[] AllowedExpiryDays = [7, 14, 30];

    public const int PersonalNoteMaxLength = 1000;

    public sealed record EmailJob(
        string Email,
        string FullName,
        string UniversityName,
        string Link,
        string? PersonalNote,
        int ExpiresInDays,
        bool ExistingAccount);

    public sealed record Staged(InstituteAdminInviteResultDto Result, EmailJob Email);

    public static string HashToken(string rawToken) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken.Trim()))).ToLowerInvariant();

    private static (string Raw, string Hash) NewToken()
    {
        var raw = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        return (raw, HashToken(raw));
    }

    private static string SiteBase(AppConfiguration configuration) =>
        !string.IsNullOrWhiteSpace(configuration.SiteUrl)
            ? configuration.SiteUrl.TrimEnd('/')
            : (configuration.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");

    public static string ActivationUrl(AppConfiguration configuration, string rawToken) =>
        $"{SiteBase(configuration)}/activate?token={rawToken}";

    public static string SignInUrl(AppConfiguration configuration) =>
        $"{SiteBase(configuration)}/auth?mode=signin";

    /// <summary>
    /// Stages one invitation (or refreshes the pending one for the same address) and saves it.
    /// An address whose account is already active is attached to the institute now rather than sent a
    /// token: one account, one password — the account system has no second login to hand out.
    /// </summary>
    public static async Task<ErrorOr<Staged>> StageAsync(
        University university,
        InstituteAdminInviteInputDto input,
        string? personalNote,
        int expiresInDays,
        Guid invitedByUserId,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        CancellationToken cancellationToken)
    {
        var email = input.Email.Trim().ToLowerInvariant();
        var fullName = input.FullName.Trim();
        var phone = string.IsNullOrWhiteSpace(input.Phone) ? null : input.Phone.Trim();
        var note = string.IsNullOrWhiteSpace(personalNote) ? null : personalNote.Trim();

        var user = await users.Get()
            .AsTracking()
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == email, cancellationToken);

        if (user is not null)
        {
            if (user.UniversityId.HasValue && user.UniversityId != university.Id)
            {
                return Error.Conflict(
                    ErrorCodes.Institute.AccountBelongsToAnotherInstitute,
                    localizer[ErrorCodes.Institute.AccountBelongsToAnotherInstitute]);
            }

            if (user.UniversityId == university.Id && user.UserRoles.Any(r => r.RoleId == SystemRoles.InstituteAdmin))
            {
                return Error.Conflict(
                    ErrorCodes.Institute.AlreadyInstituteAdmin,
                    localizer[ErrorCodes.Institute.AlreadyInstituteAdmin]);
            }
        }

        var now = DateTime.UtcNow;
        var expiresAt = now.AddDays(expiresInDays);
        var (rawToken, tokenHash) = NewToken();
        var attachNow = user is { IsActive: true };

        if (attachNow)
        {
            user!.UniversityId = university.Id;
            user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = SystemRoles.InstituteAdmin });
        }

        var invitation = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(i => i.UniversityId == university.Id
                                      && i.Email == email
                                      && i.Status == InvitationStatus.Pending, cancellationToken);

        if (invitation is null)
        {
            invitation = new InstituteAdminInvitation
            {
                Id = Guid.CreateVersion7(),
                UniversityId = university.Id,
                Email = email,
                CreatedAt = now,
            };
            await invitations.AddAsync(Fill(invitation), cancellationToken);
        }
        else
        {
            Fill(invitation);
            invitation.UpdatedAt = now;
            await invitations.SaveChangesAsync(cancellationToken);
        }

        var link = attachNow ? SignInUrl(configuration) : ActivationUrl(configuration, rawToken);

        return new Staged(
            new InstituteAdminInviteResultDto(
                invitation.Id,
                fullName,
                email,
                attachNow ? "Active" : "Pending",
                attachNow ? null : expiresAt,
                attachNow ? null : link,
                attachNow),
            new EmailJob(email, fullName, university.Name, link, note, expiresInDays, attachNow));

        InstituteAdminInvitation Fill(InstituteAdminInvitation row)
        {
            row.FullName = fullName;
            row.Phone = phone;
            row.PersonalNote = note;
            row.InvitationTokenHash = tokenHash;
            row.ExpiresAt = expiresAt;
            row.InvitedByUserId = invitedByUserId;
            row.Status = attachNow ? InvitationStatus.Accepted : InvitationStatus.Pending;
            row.AcceptedAt = attachNow ? now : null;
            row.UserId = attachNow ? user!.Id : null;
            return row;
        }
    }

    /// <summary>
    /// Sends the invitation emails on a background scope. A failed send is logged, never thrown: the
    /// invitation exists either way, and Resend is the recovery.
    /// </summary>
    public static void DispatchEmails(IServiceScopeFactory scopeFactory, IReadOnlyList<EmailJob> jobs)
    {
        if (jobs.Count == 0) return;

        _ = Task.Run(async () =>
        {
            using var scope = scopeFactory.CreateScope();
            var templates = scope.ServiceProvider.GetRequiredService<INotificationTemplateService>();
            var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
            var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>()
                .CreateLogger(typeof(InstituteAdminInviteHelper));

            foreach (var job in jobs)
            {
                try
                {
                    var values = new Dictionary<string, object>
                    {
                        ["AdminName"] = job.FullName,
                        ["UniversityName"] = job.UniversityName,
                        ["ActivationLink"] = job.Link,
                        ["PersonalNote"] = job.PersonalNote ?? string.Empty,
                        ["ExpiresInDays"] = job.ExpiresInDays,
                        ["ExistingAccount"] = job.ExistingAccount,
                    };

                    var rendered = await templates.RenderForChannelsAsync(
                        NotificationTemplateKeys.InstituteAdminInvitation,
                        NotificationChannelFlags.Email,
                        values,
                        CancellationToken.None);

                    if (rendered.TryGetValue(NotificationChannel.Email, out var email) &&
                        !string.IsNullOrWhiteSpace(email.Content))
                    {
                        await emailSender.SendAsync(
                            job.Email,
                            job.FullName,
                            email.Subject ?? $"You're invited to run {job.UniversityName} on SkillOS",
                            email.Content,
                            cancellationToken: CancellationToken.None);
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Failed to send institute admin invitation to {Email}", job.Email);
                }
            }
        });
    }
}
