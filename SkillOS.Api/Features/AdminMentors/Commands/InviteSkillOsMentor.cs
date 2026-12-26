using System.Security.Cryptography;
using System.Text;
using ErrorOr;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.AdminMentors.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminMentors.Commands;

public sealed record InviteSkillOsMentorCommand : IRequest<ErrorOr<InviteSkillOsMentorResultDto>>
{
    public string FullName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string? Title { get; init; }
    public string? Bio { get; init; }
    public Guid? CourseId { get; init; }
}

public sealed class InviteSkillOsMentorValidator : LocalizedValidatorBase<InviteSkillOsMentorCommand>
{
    public InviteSkillOsMentorValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(255);
        RuleFor(x => x.Title).MaximumLength(200);
        RuleFor(x => x.Bio).MaximumLength(2000);
    }
}

public sealed class InviteSkillOsMentorHandler(
    IUserRepository users,
    IInstructorRepository instructors,
    ICourseDetailRepository courses,
    IMentorInvitationRepository mentorInvitations,
    UserContext userContext,
    AppConfiguration configuration,
    IServiceScopeFactory serviceScopeFactory,
    IStringLocalizer localizer,
    ILogger<InviteSkillOsMentorHandler> logger)
    : IRequestHandler<InviteSkillOsMentorCommand, ErrorOr<InviteSkillOsMentorResultDto>>
{
    public async Task<ErrorOr<InviteSkillOsMentorResultDto>> Handle(
        InviteSkillOsMentorCommand request,
        CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var fullName = request.FullName.Trim();
        var title = string.IsNullOrWhiteSpace(request.Title) ? "SkillOS Mentor" : request.Title.Trim();
        var bio = request.Bio?.Trim() ?? string.Empty;
        var now = DateTime.UtcNow;

        CourseDetail? targetCourse = null;
        if (request.CourseId.HasValue && request.CourseId.Value != Guid.Empty)
        {
            targetCourse = await courses.Get()
                .AsTracking()
                .Include(c => c.Instructor)
                .FirstOrDefaultAsync(
                    c => c.Id == request.CourseId.Value && !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted),
                    cancellationToken);

            if (targetCourse is null)
            {
                return Error.NotFound(ErrorCodes.Course.NotFound, localizer[ErrorCodes.Course.NotFound, request.CourseId.Value]);
            }

            var hasAssignedMentor =
                targetCourse.InstructorId != SystemInstructors.DefaultSkillOsInstructorId &&
                targetCourse.Instructor is not null &&
                !targetCourse.Instructor.IsDeleted &&
                targetCourse.Instructor.IsActive;

            var hasPendingInviteForCourse = await mentorInvitations.Get()
                .AnyAsync(
                    mi => !mi.IsDeleted &&
                          mi.CourseId == targetCourse.Id &&
                          mi.Status == InvitationStatus.Pending &&
                          mi.ExpiresAt > now &&
                          mi.Email.ToLower() != email,
                    cancellationToken);

            if (hasAssignedMentor || hasPendingInviteForCourse)
            {
                return Error.Conflict(
                    ErrorCodes.Course.MentorAlreadyAssigned,
                    localizer[ErrorCodes.Course.MentorAlreadyAssigned]);
            }
        }

        var existingUser = await users.Get()
            .AsTracking()
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == email && !u.IsDeleted, cancellationToken);

        await using var tx = await instructors.BeginTransactionAsync(cancellationToken);

        if (existingUser is not null && existingUser.IsActive)
        {
            if (existingUser.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.Learner))
            {
                return Error.Conflict(ErrorCodes.Cohort.CannotInviteLearnerAsMentor, localizer[ErrorCodes.Cohort.CannotInviteLearnerAsMentor]);
            }

            if (!existingUser.UserRoles.Any(ur => !ur.IsDeleted && ur.RoleId == SystemRoles.SkillOSMentor))
            {
                existingUser.UserRoles.Add(new UserRole
                {
                    UserId = existingUser.Id,
                    RoleId = SystemRoles.SkillOSMentor,
                    IsActive = true,
                    CreatedAt = now,
                });
            }

            var instructor = await instructors.Get()
                .AsTracking()
                .FirstOrDefaultAsync(i => i.UserId == existingUser.Id && !i.IsDeleted, cancellationToken);

            if (instructor is null)
            {
                instructor = new Instructor
                {
                    Id = Guid.CreateVersion7(),
                    UserId = existingUser.Id,
                    Name = fullName,
                    Title = title,
                    Bio = bio,
                    IsVerified = true,
                    IsActive = true,
                    CreatedAt = now,
                };
                await instructors.AddAsync(instructor, cancellationToken);
            }

            if (targetCourse is not null)
            {
                targetCourse.InstructorId = instructor.Id;
                targetCourse.UpdatedAt = now;
            }

            await instructors.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);

            return new InviteSkillOsMentorResultDto(
                instructor.Id,
                email,
                instructor.Name,
                "Active",
                string.Empty,
                null);
        }

        var existingInvite = await mentorInvitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(
                mi => !mi.CohortId.HasValue &&
                      !mi.UniversityId.HasValue &&
                      mi.Email.ToLower() == email &&
                      mi.Status == InvitationStatus.Pending &&
                      !mi.IsDeleted,
                cancellationToken);

        Instructor? instructorRecord = null;
        if (existingInvite?.InstructorId is Guid existingInstructorId)
        {
            instructorRecord = await instructors.Get()
                .AsTracking()
                .FirstOrDefaultAsync(i => i.Id == existingInstructorId && !i.IsDeleted, cancellationToken);
        }

        if (instructorRecord is null)
        {
            instructorRecord = new Instructor
            {
                Id = Guid.CreateVersion7(),
                Name = fullName,
                Title = title,
                Bio = bio,
                IsVerified = true,
                IsActive = true,
                CreatedAt = now,
            };
            await instructors.AddAsync(instructorRecord, cancellationToken);
        }

        if (targetCourse is not null)
        {
            targetCourse.InstructorId = instructorRecord.Id;
            targetCourse.UpdatedAt = now;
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

        Guid inviteId;
        if (existingInvite is not null)
        {
            existingInvite.InstructorId = instructorRecord.Id;
            existingInvite.CourseId = targetCourse?.Id ?? existingInvite.CourseId;
            existingInvite.FullName = fullName;
            existingInvite.InvitationTokenHash = lookupHash;
            existingInvite.ExpiresAt = expiresAt;
            existingInvite.UpdatedAt = now;
            inviteId = existingInvite.Id;
        }
        else
        {
            var newInvite = new MentorInvitation
            {
                Id = Guid.CreateVersion7(),
                CourseId = targetCourse?.Id,
                InstructorId = instructorRecord.Id,
                Email = email,
                FullName = fullName,
                InvitationTokenHash = lookupHash,
                InvitationTokenSalt = string.Empty,
                ExpiresAt = expiresAt,
                Status = InvitationStatus.Pending,
                InvitedByUserId = userContext.UserId,
                CreatedAt = now,
            };
            await mentorInvitations.AddAsync(newInvite, cancellationToken);
            inviteId = newInvite.Id;
        }

        await mentorInvitations.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        SkillOsMentorInviteHelper.DispatchInviteEmail(
            new SkillOsMentorInviteHelper.InviteEmailJob(
                email,
                fullName,
                targetCourse?.Title ?? "SkillOS",
                activationUrl),
            serviceScopeFactory,
            logger);

        return new InviteSkillOsMentorResultDto(
            inviteId,
            email,
            fullName,
            "Pending",
            activationUrl,
            expiresAt);
    }
}
