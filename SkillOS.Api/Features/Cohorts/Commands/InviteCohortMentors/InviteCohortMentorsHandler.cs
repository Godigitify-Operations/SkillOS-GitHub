using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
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

namespace SkillOS.Api.Features.Cohorts.Commands.InviteCohortMentors;

public class InviteCohortMentorsHandler : IRequestHandler<InviteCohortMentorsCommand, ErrorOr<List<MentorInvitationDto>>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IUserRepository _userRepository;
    private readonly IInstructorRepository _instructorRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly UserContext _userContext;
    private readonly AppConfiguration _configuration;
    private readonly IServiceScopeFactory _serviceScopeFactory;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<InviteCohortMentorsHandler> _logger;

    public InviteCohortMentorsHandler(
        ICohortRepository cohortRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IUserRepository userRepository,
        IInstructorRepository instructorRepository,
        ICohortTenantScope tenantScope,
        UserContext userContext,
        AppConfiguration configuration,
        IServiceScopeFactory serviceScopeFactory,
        IStringLocalizer localizer,
        ILogger<InviteCohortMentorsHandler> logger)
    {
        _cohortRepository = cohortRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _userRepository = userRepository;
        _instructorRepository = instructorRepository;
        _tenantScope = tenantScope;
        _userContext = userContext;
        _configuration = configuration;
        _serviceScopeFactory = serviceScopeFactory;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<List<MentorInvitationDto>>> Handle(
        InviteCohortMentorsCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.CohortId))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var cohort = await _cohortRepository.Get()
            .Include(c => c.University)
            .FirstOrDefaultAsync(c => c.Id == request.CohortId && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (cohort.Status == CohortStatus.Completed || cohort.Status == CohortStatus.Cancelled)
        {
            return Error.Validation(
                ErrorCodes.Cohort.ClosedForMentors,
                _localizer[ErrorCodes.Cohort.ClosedForMentors]);
        }

        if (request.Semester.HasValue)
        {
            var hasConfiguredSemesters = cohort.Semesters.Count > 0 || cohort.CurrentSemester.HasValue;
            if (hasConfiguredSemesters &&
                !cohort.Semesters.Contains(request.Semester.Value) &&
                cohort.CurrentSemester != request.Semester.Value)
            {
                return Error.Validation(
                    ErrorCodes.Cohort.SemesterNotConfigured,
                    _localizer[ErrorCodes.Cohort.SemesterNotConfigured]);
            }
        }

        var normalizedEmails = request.Emails
            .Select(e => e.Trim().ToLowerInvariant())
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Distinct()
            .ToList();

        if (normalizedEmails.Count == 0)
        {
            return Error.Validation(
                ErrorCodes.Cohort.MentorEmailsRequired,
                _localizer[ErrorCodes.Cohort.MentorEmailsRequired]);
        }

        var baseUrl = !string.IsNullOrWhiteSpace(_configuration.SiteUrl)
            ? _configuration.SiteUrl.TrimEnd('/')
            : (_configuration.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");

        var now = DateTime.UtcNow;
        var expiresAt = now.AddDays(7);

        var existingUsers = await _userRepository.Get()
            .Include(u => u.UserRoles)
            .Where(u => !u.IsDeleted && u.Email != null && normalizedEmails.Contains(u.Email.ToLower()))
            .ToListAsync(cancellationToken);
        var usersByEmail = existingUsers
            .Where(u => !string.IsNullOrWhiteSpace(u.Email))
            .ToDictionary(u => u.Email!.Trim().ToLowerInvariant(), u => u);

        var existingUserIds = existingUsers.Select(u => u.Id).ToList();
        var existingInstructors = existingUserIds.Count > 0
            ? await _instructorRepository.Get()
                .Where(i => !i.IsDeleted && i.UserId.HasValue && existingUserIds.Contains(i.UserId.Value))
                .ToListAsync(cancellationToken)
            : new List<Instructor>();
        var instructorsByUserId = existingInstructors.ToDictionary(i => i.UserId!.Value, i => i);

        var existingCohortMentors = await _cohortMentorRepository.Get()
            .Where(cm => cm.CohortId == cohort.Id && !cm.IsDeleted)
            .ToListAsync(cancellationToken);
        var assignedInstructorIds = existingCohortMentors.Select(cm => cm.InstructorId).ToHashSet();
        if (cohort.LeadInstructorId.HasValue)
        {
            assignedInstructorIds.Add(cohort.LeadInstructorId.Value);
        }

        var existingPendingInvites = await _mentorInvitationRepository.Get()
            .AsTracking()
            .Where(mi => mi.CohortId == cohort.Id && !mi.IsDeleted && mi.Status == InvitationStatus.Pending)
            .ToListAsync(cancellationToken);
        var pendingByEmail = existingPendingInvites
            .ToDictionary(mi => mi.Email.Trim().ToLowerInvariant(), mi => mi);

        var studentInviteEmails = (await _studentInvitationRepository.Get()
            .AsNoTracking()
            .Where(si => !si.IsDeleted &&
                si.Status != InvitationStatus.Revoked &&
                normalizedEmails.Contains(si.Email.ToLower()))
            .Select(si => si.Email)
            .ToListAsync(cancellationToken))
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var results = new List<MentorInvitationDto>();
        var invitationsToAdd = new List<MentorInvitation>();
        var emailDispatchJobs = new List<(string Email, string? FullName, string ActivationUrl)>();

        await using var tx = await _mentorInvitationRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            foreach (var email in normalizedEmails)
            {
                if (studentInviteEmails.Contains(email))
                {
                    results.Add(new MentorInvitationDto
                    {
                        Id = Guid.Empty,
                        Email = email,
                        FullName = email.Split('@')[0],
                        Status = nameof(MentorInviteDispatchStatus.Skipped),
                        DispatchStatus = MentorInviteDispatchStatus.Skipped,
                        Code = ErrorCodes.Cohort.CannotInviteLearnerAsMentor,
                        Message = _localizer[ErrorCodes.Cohort.CannotInviteLearnerAsMentor],
                        ActivationUrl = string.Empty,
                        ExpiresAt = now,
                        CreatedAt = now
                    });
                    continue;
                }

                if (usersByEmail.TryGetValue(email, out var existingUser))
                {
                    if (cohort.UniversityId.HasValue &&
                        (!existingUser.UniversityId.HasValue || existingUser.UniversityId.Value != cohort.UniversityId.Value))
                    {
                        results.Add(new MentorInvitationDto
                        {
                            Id = existingUser.Id,
                            Email = email,
                            FullName = existingUser.UserName,
                            Status = nameof(MentorInviteDispatchStatus.Skipped),
                            DispatchStatus = MentorInviteDispatchStatus.Skipped,
                            Code = ErrorCodes.Cohort.MentorWrongInstitution,
                            Message = _localizer[ErrorCodes.Cohort.MentorWrongInstitution],
                            ActivationUrl = string.Empty,
                            ExpiresAt = now,
                            CreatedAt = now
                        });
                        continue;
                    }

                    if (existingUser.UserRoles.Any(ur => ur.RoleId == SystemRoles.Learner && !ur.IsDeleted))
                    {
                        results.Add(new MentorInvitationDto
                        {
                            Id = existingUser.Id,
                            Email = email,
                            FullName = existingUser.UserName,
                            Status = nameof(MentorInviteDispatchStatus.Skipped),
                            DispatchStatus = MentorInviteDispatchStatus.Skipped,
                            Code = ErrorCodes.Cohort.CannotInviteLearnerAsMentor,
                            Message = _localizer[ErrorCodes.Cohort.CannotInviteLearnerAsMentor],
                            ActivationUrl = string.Empty,
                            ExpiresAt = now,
                            CreatedAt = now
                        });
                        continue;
                    }

                    if (!existingUser.UserRoles.Any(ur => ur.RoleId == SystemRoles.Instructor && !ur.IsDeleted))
                    {
                        results.Add(new MentorInvitationDto
                        {
                            Id = existingUser.Id,
                            Email = email,
                            FullName = existingUser.UserName,
                            Status = nameof(MentorInviteDispatchStatus.Skipped),
                            DispatchStatus = MentorInviteDispatchStatus.Skipped,
                            Code = ErrorCodes.Cohort.MentorRoleRequired,
                            Message = _localizer[ErrorCodes.Cohort.MentorRoleRequired],
                            ActivationUrl = string.Empty,
                            ExpiresAt = now,
                            CreatedAt = now
                        });
                        continue;
                    }

                    // Ensure Instructor user has UniversityId set
                    if (!existingUser.UniversityId.HasValue || existingUser.UniversityId.Value == Guid.Empty)
                    {
                        existingUser.UniversityId = cohort.UniversityId;
                        await _userRepository.UpdateAsync(existingUser, cancellationToken);
                    }

                    // Ensure Instructor profile exists
                    if (!instructorsByUserId.TryGetValue(existingUser.Id, out var instructor))
                    {
                        instructor = new Instructor
                        {
                            Id = Guid.CreateVersion7(),
                            UserId = existingUser.Id,
                            Name = !string.IsNullOrWhiteSpace(existingUser.UserName) ? existingUser.UserName : email.Split('@')[0],
                            Title = "Faculty Mentor",
                            Bio = string.Empty,
                            IsVerified = true,
                            CreatedAt = now
                        };
                        await _instructorRepository.AddAsync(instructor, cancellationToken);
                        instructorsByUserId[existingUser.Id] = instructor;
                    }

                    if (assignedInstructorIds.Contains(instructor.Id))
                    {
                        results.Add(new MentorInvitationDto
                        {
                            Id = instructor.Id,
                            Email = email,
                            FullName = instructor.Name,
                            Status = nameof(MentorInviteDispatchStatus.AlreadyMentor),
                            DispatchStatus = MentorInviteDispatchStatus.AlreadyMentor,
                            Code = ErrorCodes.Cohort.MentorAlreadyAssigned,
                            Message = _localizer[ErrorCodes.Cohort.MentorAlreadyAssigned],
                            ActivationUrl = string.Empty,
                            ExpiresAt = now,
                            CreatedAt = now
                        });
                        continue;
                    }

                    await _cohortMentorRepository.AddAsync(new CohortMentor
                    {
                        Id = Guid.CreateVersion7(),
                        CohortId = cohort.Id,
                        InstructorId = instructor.Id,
                        IsLead = false,
                        Semester = request.Semester,
                        AssignedAt = now,
                        CreatedAt = now
                    }, cancellationToken);
                    assignedInstructorIds.Add(instructor.Id);

                    results.Add(new MentorInvitationDto
                    {
                        Id = instructor.Id,
                        Email = email,
                        FullName = instructor.Name,
                        Status = nameof(MentorInviteDispatchStatus.AddedToBatch),
                        DispatchStatus = MentorInviteDispatchStatus.AddedToBatch,
                        Semester = request.Semester,
                        Code = ErrorCodes.Cohort.MentorAddedToBatch,
                        Message = _localizer[ErrorCodes.Cohort.MentorAddedToBatch],
                        ActivationUrl = string.Empty,
                        ExpiresAt = now,
                        CreatedAt = now
                    });
                    continue;
                }

                // Generate raw token and SHA-256 hash
                var rawTokenBytes = RandomNumberGenerator.GetBytes(32);
                var rawToken = Convert.ToBase64String(rawTokenBytes)
                    .Replace('+', '-')
                    .Replace('/', '_')
                    .TrimEnd('=');
                var lookupHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();
                var activationUrl = $"{baseUrl}/activate?token={Uri.EscapeDataString(rawToken)}";

                if (pendingByEmail.TryGetValue(email, out var existingInvite))
                {
                    existingInvite.Semester = request.Semester ?? existingInvite.Semester;
                    existingInvite.InvitationTokenHash = lookupHash;
                    existingInvite.ExpiresAt = expiresAt;
                    existingInvite.UpdatedAt = now;

                    emailDispatchJobs.Add((email, existingInvite.FullName, activationUrl));

                    results.Add(new MentorInvitationDto
                    {
                        Id = existingInvite.Id,
                        Email = email,
                        FullName = existingInvite.FullName,
                        Status = nameof(MentorInviteDispatchStatus.Sent),
                        DispatchStatus = MentorInviteDispatchStatus.Sent,
                        Semester = existingInvite.Semester,
                        ActivationUrl = activationUrl,
                        ExpiresAt = expiresAt,
                        CreatedAt = existingInvite.CreatedAt
                    });
                }
                else
                {
                    var invitation = new MentorInvitation
                    {
                        Id = Guid.CreateVersion7(),
                        UniversityId = cohort.UniversityId,
                        CohortId = cohort.Id,
                        Semester = request.Semester,
                        Email = email,
                        InvitationTokenHash = lookupHash,
                        InvitationTokenSalt = string.Empty,
                        ExpiresAt = expiresAt,
                        Status = InvitationStatus.Pending,
                        InvitedByUserId = _userContext.UserId,
                        CreatedAt = now
                    };

                    invitationsToAdd.Add(invitation);
                    emailDispatchJobs.Add((email, null, activationUrl));

                    results.Add(new MentorInvitationDto
                    {
                        Id = invitation.Id,
                        Email = email,
                        FullName = null,
                        Status = nameof(MentorInviteDispatchStatus.Sent),
                        DispatchStatus = MentorInviteDispatchStatus.Sent,
                        Semester = invitation.Semester,
                        ActivationUrl = activationUrl,
                        ExpiresAt = expiresAt,
                        CreatedAt = now
                    });
                }
            }

            if (invitationsToAdd.Count > 0)
            {
                await _mentorInvitationRepository.BulkAddAsync(invitationsToAdd, cancellationToken);
            }
            await _mentorInvitationRepository.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        if (emailDispatchJobs.Count > 0)
        {
            var universityName = cohort.University?.Name ?? "SkillOS";
            var batchName = cohort.Name;
            var scopeFactory = _serviceScopeFactory;
            var logger = _logger;

            _ = Task.Run(async () =>
            {
                using var scope = scopeFactory.CreateScope();
                var templateService = scope.ServiceProvider.GetRequiredService<INotificationTemplateService>();
                var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

                foreach (var job in emailDispatchJobs)
                {
                    try
                    {
                        var values = new Dictionary<string, object>
                        {
                            ["MentorName"] = job.FullName ?? "Mentor",
                            ["UniversityName"] = universityName,
                            ["BatchName"] = batchName,
                            ["ActivationLink"] = job.ActivationUrl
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
                                emailTemplate.Subject ?? $"You are invited as a Mentor to {universityName}",
                                emailTemplate.Content,
                                cancellationToken: CancellationToken.None);
                        }
                    }
                    catch (Exception ex)
                    {
                        logger.LogError(ex, "Failed to send mentor invitation email to {Email}", job.Email);
                    }
                }
            });
        }

        return results;
    }
}
