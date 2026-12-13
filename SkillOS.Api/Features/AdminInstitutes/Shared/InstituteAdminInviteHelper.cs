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
/// email. Callers own the transaction and call <see cref="SendEmailsAsync"/> only after committing, so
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

            if (user.UniversityId == university.Id
                && user.UserRoles.Any(r => !r.IsDeleted && r.RoleId == SystemRoles.InstituteAdmin))
            {
                return Error.Conflict(
                    ErrorCodes.Institute.AlreadyInstituteAdmin,
                    localizer[ErrorCodes.Institute.AlreadyInstituteAdmin]);
            }

            // Only an account with no other role can become an institute admin. A student would be
            // re-homed to this institute, and a platform administrator would be tied to one campus. Both
            // would happen on the inviter's word alone, because an active account is attached without
            // an acceptance step. The inviter's own account is refused for the same reason.
            if (user.Id == invitedByUserId
                || user.UserRoles.Any(r => !r.IsDeleted && r.RoleId != SystemRoles.InstituteAdmin))
            {
                return Error.Conflict(
                    ErrorCodes.Institute.AccountNotEligibleForInstituteAdmin,
                    localizer[ErrorCodes.Institute.AccountNotEligibleForInstituteAdmin]);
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
                attachNow,
                EmailSent: false),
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
    /// Sends each staged invitation's email and reports, per person, whether it went. Called after the
    /// commit, and awaited within the request rather than fired into the background. A send that dies
    /// with a recycled worker would otherwise vanish while the UI said "emailed". It is not queued on
    /// Hangfire either, because the job data would have to hold the raw token that only the email link
    /// is meant to carry. A failure is logged, never thrown: the invitation exists either way, the
    /// result says the email did not go, and the link can be copied or the invite resent.
    /// </summary>
    public static async Task<List<InstituteAdminInviteResultDto>> SendEmailsAsync(
        IReadOnlyList<Staged> staged,
        INotificationTemplateService templates,
        IEmailSender emailSender,
        ILogger logger)
    {
        var results = new List<InstituteAdminInviteResultDto>(staged.Count);
        foreach (var item in staged)
        {
            var sent = await TrySendAsync(item.Email, templates, emailSender, logger);
            results.Add(item.Result with { EmailSent = sent });
        }

        return results;
    }

    private static async Task<bool> TrySendAsync(
        EmailJob job,
        INotificationTemplateService templates,
        IEmailSender emailSender,
        ILogger logger)
    {
        if (!emailSender.IsConfigured)
        {
            logger.LogWarning("Email is not configured; institute admin invitation to {Email} was not sent", job.Email);
            return false;
        }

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

            // CancellationToken.None: the invitation is committed, so a caller who disconnects should
            // not cut its email off halfway.
            var rendered = await templates.RenderForChannelsAsync(
                NotificationTemplateKeys.InstituteAdminInvitation,
                NotificationChannelFlags.Email,
                values,
                CancellationToken.None);

            if (!rendered.TryGetValue(NotificationChannel.Email, out var email) || string.IsNullOrWhiteSpace(email.Content))
            {
                logger.LogError("Institute admin invitation template rendered no email body for {Email}", job.Email);
                return false;
            }

            await emailSender.SendAsync(
                job.Email,
                job.FullName,
                email.Subject ?? $"You're invited to run {job.UniversityName} on SkillOS",
                email.Content,
                cancellationToken: CancellationToken.None);
            return true;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to send institute admin invitation to {Email}", job.Email);
            return false;
        }
    }
}
