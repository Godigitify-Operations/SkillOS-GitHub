using System.Security.Cryptography;
using System.Text;
using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.Courses.Shared;

/// <summary>
/// Links an existing active user or dispatches a <see cref="MentorInvitation"/> for a standalone
/// SkillOS course instructor so they can sign in as <see cref="SystemRoles.SkillOSMentor"/>.
/// </summary>
internal static class SkillOsMentorInviteHelper
{
    public sealed record InviteEmailJob(string Email, string? FullName, string CourseTitle, string ActivationUrl);

    public static async Task<ErrorOr<InviteEmailJob?>> PrepareLinkOrInviteAsync(
        CourseDetail course,
        Instructor instructor,
        string? rawEmail,
        Guid invitedByUserId,
        IUserRepository users,
        IInstructorRepository instructors,
        IMentorInvitationRepository mentorInvitations,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        DateTime now,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(rawEmail) || instructor.UserId.HasValue)
        {
            return (InviteEmailJob?)null;
        }

        var email = rawEmail.Trim().ToLowerInvariant();
        var existingUser = await users.Get()
            .AsTracking()
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == email && !u.IsDeleted, cancellationToken);

        if (existingUser is not null && existingUser.IsActive)
        {
            if (existingUser.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.Learner))
            {
                return Error.Conflict(
                    ErrorCodes.Cohort.CannotInviteLearnerAsMentor,
                    localizer[ErrorCodes.Cohort.CannotInviteLearnerAsMentor]);
            }

            if (!existingUser.UserRoles.Any(ur => ur.RoleId == SystemRoles.SkillOSMentor && !ur.IsDeleted))
            {
                existingUser.UserRoles.Add(new UserRole
                {
                    UserId = existingUser.Id,
                    RoleId = SystemRoles.SkillOSMentor,
                    IsActive = true,
                    CreatedAt = now,
                });
            }

            var existingInstructor = await instructors.Get()
                .AsTracking()
                .FirstOrDefaultAsync(i => i.UserId == existingUser.Id && !i.IsDeleted, cancellationToken);

            if (existingInstructor is not null)
            {
                if (course.InstructorId == instructor.Id && instructor.Id != existingInstructor.Id)
                {
                    course.InstructorId = existingInstructor.Id;
                    instructor.IsActive = false;
                    instructor.IsDeleted = true;
                    instructor.UpdatedAt = now;
                }
            }
            else
            {
                instructor.UserId = existingUser.Id;
            }

            return (InviteEmailJob?)null;
        }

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
        var expiresAt = now.AddDays(7);

        var existingInvite = await mentorInvitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(
                mi => mi.CourseId == course.Id
                      && mi.Email.ToLower() == email
                      && mi.Status == InvitationStatus.Pending
                      && !mi.IsDeleted,
                cancellationToken);

        if (existingInvite is not null)
        {
            existingInvite.InstructorId = instructor.Id;
            existingInvite.FullName = instructor.Name;
            existingInvite.InvitationTokenHash = lookupHash;
            existingInvite.ExpiresAt = expiresAt;
            existingInvite.UpdatedAt = now;
        }
        else
        {
            await mentorInvitations.AddAsync(new MentorInvitation
            {
                Id = Guid.CreateVersion7(),
                UniversityId = null,
                CohortId = null,
                CourseId = course.Id,
                InstructorId = instructor.Id,
                Email = email,
                FullName = instructor.Name,
                InvitationTokenHash = lookupHash,
                InvitationTokenSalt = string.Empty,
                ExpiresAt = expiresAt,
                Status = InvitationStatus.Pending,
                InvitedByUserId = invitedByUserId,
                CreatedAt = now,
            }, cancellationToken);
        }

        return new InviteEmailJob(email, instructor.Name, course.Title, activationUrl);
    }

    public static void DispatchInviteEmail(
        InviteEmailJob? job,
        IServiceScopeFactory serviceScopeFactory,
        ILogger logger)
    {
        if (job is null)
        {
            return;
        }

        _ = Task.Run(async () =>
        {
            using var scope = serviceScopeFactory.CreateScope();
            var templateService = scope.ServiceProvider.GetRequiredService<INotificationTemplateService>();
            var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

            try
            {
                var values = new Dictionary<string, object>
                {
                    ["MentorName"] = job.FullName ?? "Mentor",
                    ["UniversityName"] = "SkillOS",
                    ["BatchName"] = job.CourseTitle,
                    ["ActivationLink"] = job.ActivationUrl,
                };

                var rendered = await templateService.RenderForChannelsAsync(
                    NotificationTemplateKeys.MentorInvitation,
                    NotificationChannelFlags.Email,
                    values,
                    CancellationToken.None);

                if (rendered.TryGetValue(NotificationChannel.Email, out var emailTemplate) &&
                    !string.IsNullOrWhiteSpace(emailTemplate.Content))
                {
                    await emailSender.SendAsync(
                        job.Email,
                        job.FullName,
                        emailTemplate.Subject ?? $"You are invited as a SkillOS Mentor for {job.CourseTitle}",
                        emailTemplate.Content,
                        cancellationToken: CancellationToken.None);
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed to dispatch SkillOS mentor invitation email to {Email}", job.Email);
            }
        });
    }
}
