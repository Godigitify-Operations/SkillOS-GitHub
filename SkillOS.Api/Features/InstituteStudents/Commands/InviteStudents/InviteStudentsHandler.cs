using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Persistance.Common;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;

public class InviteStudentsHandler : IRequestHandler<InviteStudentsCommand, ErrorOr<List<StudentInvitationDto>>>
{
    private readonly IUniversityRepository _universityRepository;
    private readonly ICohortRepository _cohortRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly ICohortMemberRepository _cohortMemberRepository;
    private readonly SkillOS.Api.Shared.IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly AppConfiguration _configuration;
    private readonly IServiceScopeFactory _serviceScopeFactory;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<InviteStudentsHandler> _logger;

    public InviteStudentsHandler(
        IUniversityRepository universityRepository,
        ICohortRepository cohortRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        ICohortMemberRepository cohortMemberRepository,
        SkillOS.Api.Shared.IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        AppConfiguration configuration,
        IServiceScopeFactory serviceScopeFactory,
        IStringLocalizer localizer,
        ILogger<InviteStudentsHandler> logger)
    {
        _universityRepository = universityRepository;
        _cohortRepository = cohortRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _cohortMemberRepository = cohortMemberRepository;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _configuration = configuration;
        _serviceScopeFactory = serviceScopeFactory;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<List<StudentInvitationDto>>> Handle(
        InviteStudentsCommand request,
        CancellationToken cancellationToken)
    {
        if (request.Students == null || request.Students.Count == 0)
        {
            return Error.Validation(ErrorCodes.Institute.StudentsRequired, _localizer[ErrorCodes.Institute.StudentsRequired]);
        }

        if (request.Students.Count > 500)
        {
            return Error.Validation(ErrorCodes.Institute.BatchTooLarge, _localizer[ErrorCodes.Institute.BatchTooLarge]);
        }

        // 1. Resolve target University
        Domain.Universities.University? university = null;
        if (request.UniversityId.HasValue)
        {
            university = await _universityRepository.Get()
                .FirstOrDefaultAsync(u => !u.IsDeleted && u.Id == request.UniversityId.Value, cancellationToken);

            if (university == null)
            {
                return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
            }
        }
        else if (request.CohortId.HasValue)
        {
            var targetCohort = await _cohortRepository.Get()
                .Include(c => c.University)
                .FirstOrDefaultAsync(c => c.Id == request.CohortId.Value && !c.IsDeleted, cancellationToken);
            university = targetCohort?.University;
        }
        else
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        var invitingUser = await _userRepository.Get().Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Id == _userContext.UserId && u.IsActive, cancellationToken);
        if (invitingUser == null || (!invitingUser.UserRoles.Any(r => r.RoleId == SystemRoles.Administrator) &&
            !((invitingUser.UserRoles.Any(r => r.RoleId == SystemRoles.InstituteAdmin) ||
               invitingUser.UserRoles.Any(r => r.RoleId == SystemRoles.Instructor)) &&
              university != null && invitingUser.UniversityId == university.Id)))
            return Error.Forbidden(ErrorCodes.Course.InviteForbidden, _localizer[ErrorCodes.Course.InviteForbidden]);

        var batchScope = await _instructorBatchScope.ResolveAsync(university?.Id, cancellationToken);

        var baseUrl = !string.IsNullOrWhiteSpace(_configuration.SiteUrl)
            ? _configuration.SiteUrl.TrimEnd('/')
            : (_configuration.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");

        var results = new List<StudentInvitationDto>();
        var invitationsToAdd = new List<StudentInvitation>();
        var emailDispatchJobs = new List<(string Email, string? FullName, string ActivationUrl)>();

        Guid? cohortId = request.CohortId;
        var batchName = request.BatchName?.Trim();

        Domain.Universities.Cohort? resolvedCohort = null;
        if (!cohortId.HasValue && !string.IsNullOrWhiteSpace(batchName))
        {
            resolvedCohort = await _cohortRepository.Get().Include(c => c.Programme)
                .FirstOrDefaultAsync(c =>
                    (university != null ? c.UniversityId == university.Id : c.UniversityId == null) &&
                    c.Name == batchName &&
                    !c.IsDeleted, cancellationToken);
            if (resolvedCohort != null)
            {
                cohortId = resolvedCohort.Id;
            }
        }
        else if (cohortId.HasValue)
        {
            resolvedCohort = await _cohortRepository.Get().Include(c => c.Programme)
                .FirstOrDefaultAsync(c => c.Id == cohortId.Value && !c.IsDeleted, cancellationToken);
            if (resolvedCohort == null || (university != null && resolvedCohort.UniversityId != university.Id))
            {
                return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
            }
            if (string.IsNullOrWhiteSpace(batchName))
            {
                batchName = resolvedCohort.Name;
            }
        }

        if (batchScope.IsBatchScoped && (resolvedCohort == null || !batchScope.HasCohort(resolvedCohort.Id)))
        {
            return Error.Forbidden(ErrorCodes.Course.InviteBatchForbidden, _localizer[ErrorCodes.Course.InviteBatchForbidden]);
        }

        if (resolvedCohort != null &&
            (resolvedCohort.Status == CohortStatus.Cancelled || resolvedCohort.Status == CohortStatus.Completed))
        {
            return Error.Validation(ErrorCodes.Cohort.Cancelled, _localizer[ErrorCodes.Cohort.Cancelled]);
        }

        if (resolvedCohort != null && request.Semester.HasValue)
        {
            var hasConfiguredSemesters = resolvedCohort.Semesters.Count > 0 || resolvedCohort.CurrentSemester.HasValue;
            if (hasConfiguredSemesters &&
                !resolvedCohort.Semesters.Contains(request.Semester.Value) &&
                resolvedCohort.CurrentSemester != request.Semester.Value)
            {
                return Error.Validation(
                    ErrorCodes.Cohort.SemesterNotConfigured,
                    _localizer[ErrorCodes.Cohort.SemesterNotConfigured]);
            }
        }

        if (university != null)
        {
            if (resolvedCohort == null || !resolvedCohort.IsActive || !university.IsActive ||
                resolvedCohort.Programme == null || !resolvedCohort.Programme.IsActive ||
                resolvedCohort.Programme.UniversityId != university.Id || request.Semester is null or < 1 ||
                (!resolvedCohort.Semesters.Contains(request.Semester.Value) && resolvedCohort.CurrentSemester != request.Semester) ||
                (request.ProgrammeId.HasValue && request.ProgrammeId != resolvedCohort.ProgrammeId))
                return Error.Validation("Courses.InvalidEnrollment", "Select a valid batch, programme and configured semester.");
            request.ProgrammeId = resolvedCohort.ProgrammeId;
        }

        var effectiveBatchName = string.IsNullOrWhiteSpace(batchName) ? "General Pool" : batchName;
        var now = DateTime.UtcNow;
        var expiresAt = now.AddDays(7);

        var candidateEmails = request.Students
            .Where(s => !string.IsNullOrWhiteSpace(s.Email))
            .Select(s => s.Email.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (resolvedCohort != null && resolvedCohort.MaxSeats.HasValue)
        {
            var activeMemberEmails = (await _cohortMemberRepository.Get()
                .AsNoTracking()
                .Where(m => m.CohortId == resolvedCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active)
                .Select(m => m.Learner != null && m.Learner.User != null ? m.Learner.User.Email : null)
                .ToListAsync(cancellationToken))
                .Where(e => !string.IsNullOrWhiteSpace(e))
                .Select(e => e!.Trim().ToLowerInvariant())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var activeMemberCount = await _cohortMemberRepository.Get()
                .AsNoTracking()
                .CountAsync(m => m.CohortId == resolvedCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

            var pendingInviteEmails = (await _studentInvitationRepository.Get()
                .AsNoTracking()
                .Where(si => si.CohortId == resolvedCohort.Id && !si.IsDeleted && si.Status == InvitationStatus.Pending)
                .Select(si => si.Email)
                .ToListAsync(cancellationToken))
                .Where(e => !string.IsNullOrWhiteSpace(e))
                .Select(e => e.Trim().ToLowerInvariant())
                .Where(e => !activeMemberEmails.Contains(e))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var currentOccupiedSeats = activeMemberCount + pendingInviteEmails.Count;
            var netNewSeats = candidateEmails.Count(e => !activeMemberEmails.Contains(e) && !pendingInviteEmails.Contains(e));

            if (currentOccupiedSeats + netNewSeats > resolvedCohort.MaxSeats.Value)
            {
                var remainingSeats = Math.Max(0, resolvedCohort.MaxSeats.Value - currentOccupiedSeats);
                return Error.Validation(
                    ErrorCodes.Cohort.Full,
                    $"Batch '{resolvedCohort.Name}' has {remainingSeats} seat(s) remaining (max capacity {resolvedCohort.MaxSeats.Value}), cannot add {netNewSeats} new student(s).");
            }
        }

        // Fetch existing invitations for these emails in this university (or global pool) to avoid duplicate records
        var targetUniversityId = university?.Id;
        var existingInvitations = await _studentInvitationRepository.Get()
            .AsTracking()
            .Where(si => si.UniversityId == targetUniversityId && !si.IsDeleted && candidateEmails.Contains(si.Email.ToLower()))
            .ToListAsync(cancellationToken);

        // Fetch existing users & learners to detect students who are already enrolled
        var existingUsers = await _userRepository.Get()
            .AsTracking()
            .Include(u => u.Learner)
            .Where(u => !u.IsDeleted && u.Email != null && candidateEmails.Contains(u.Email.ToLower()))
            .ToListAsync(cancellationToken);

        var processedInBatch = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        await using var tx = await _studentInvitationRepository.BeginTransactionAsync(cancellationToken);
        try
        {
        foreach (var student in request.Students)
        {
            if (string.IsNullOrWhiteSpace(student.Email))
            {
                continue;
            }

            var normalizedEmail = student.Email.Trim().ToLowerInvariant();
            if (!processedInBatch.Add(normalizedEmail))
            {
                continue;
            }

            var existingUser = existingUsers.FirstOrDefault(u => string.Equals(u.Email, normalizedEmail, StringComparison.OrdinalIgnoreCase));
            var existingInvite = existingInvitations.FirstOrDefault(si => string.Equals(si.Email, normalizedEmail, StringComparison.OrdinalIgnoreCase));

            // Check if student is already an active enrolled learner in this university (or globally on SkillOS)
            var isAlreadyEnrolled = existingInvite?.Status == InvitationStatus.Accepted
                || (existingUser?.Learner != null && (university == null || existingUser.Learner.UniversityId == university.Id));

            if (isAlreadyEnrolled)
            {
                // Update cohort if admin is moving an already enrolled student to a new cohort
                if (existingUser?.Learner != null && cohortId.HasValue)
                {
                    if (existingUser.Learner.CohortId != cohortId)
                    {
                        existingUser.Learner.CohortId = cohortId;
                        await _learnerRepository.SaveChangesAsync(cancellationToken);
                    }

                    await _cohortMemberRepository.Get()
                        .Where(m => m.LearnerId == existingUser.Learner.Id && m.CohortId != cohortId.Value && m.Status == CohortMemberStatus.Active)
                        .ExecuteUpdateAsync(s => s.SetProperty(m => m.Status, CohortMemberStatus.Transferred)
                            .SetProperty(m => m.IsActive, false).SetProperty(m => m.LeftAt, now)
                            .SetProperty(m => m.TransferredToCohortId, cohortId).SetProperty(m => m.UpdatedAt, now), cancellationToken);
                    await _cohortMemberRepository.Get()
                        .Where(m => m.LearnerId == existingUser.Learner.Id && m.CohortId == cohortId.Value && m.Status == CohortMemberStatus.Active)
                        .ExecuteUpdateAsync(s => s.SetProperty(m => m.Semester, request.Semester)
                            .SetProperty(m => m.IsActive, true).SetProperty(m => m.LeftAt, (DateTime?)null)
                            .SetProperty(m => m.UpdatedAt, now), cancellationToken);
                    var alreadyMember = await _cohortMemberRepository.Get()
                        .AnyAsync(m => m.CohortId == cohortId.Value && m.LearnerId == existingUser.Learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
                    if (!alreadyMember)
                    {
                        await _cohortMemberRepository.AddAsync(new CohortMember
                        {
                            Id = Guid.CreateVersion7(),
                            CohortId = cohortId.Value,
                            LearnerId = existingUser.Learner.Id,
                            Status = CohortMemberStatus.Active,
                            Semester = request.Semester,
                            JoinedAt = now,
                            IsActive = true,
                        }, cancellationToken);
                    }
                }

                var studentDisplayName = student.FullName ?? existingInvite?.FullName ?? existingUser?.Learner?.FullName ?? normalizedEmail;
                results.Add(new StudentInvitationDto
                {
                    Id = existingInvite?.Id ?? existingUser?.Id ?? Guid.Empty,
                    Email = normalizedEmail,
                    FullName = student.FullName ?? existingInvite?.FullName ?? existingUser?.Learner?.FullName,
                    RollNumber = student.RollNumber ?? existingInvite?.RollNumber,
                    BatchName = effectiveBatchName,
                    Semester = request.Semester ?? existingInvite?.Semester,
                    Status = "Already Enrolled",
                    Message = university != null
                        ? $"{studentDisplayName} is already an active enrolled student in {university.Name}."
                        : $"{studentDisplayName} is already an active enrolled student on SkillOS.",
                    ActivationUrl = string.Empty,
                    ExpiresAt = existingInvite?.ExpiresAt ?? now
                });
                continue;
            }

            // Generate cryptographically secure random 32-byte token (hex encoded, 64 chars)
            var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            var lookupHash = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();
            var activationUrl = $"{baseUrl}/activate?token={rawToken}";

            if (existingInvite != null && existingInvite.Status == InvitationStatus.Pending)
            {
                // Re-use and update existing pending invitation instead of creating a duplicate row
                existingInvite.CohortId = cohortId;
                existingInvite.BatchName = effectiveBatchName;
                existingInvite.ProgrammeId = request.ProgrammeId ?? existingInvite.ProgrammeId;
                existingInvite.Semester = request.Semester ?? existingInvite.Semester;
                if (!string.IsNullOrWhiteSpace(student.FullName)) existingInvite.FullName = student.FullName.Trim();
                if (!string.IsNullOrWhiteSpace(student.RollNumber)) existingInvite.RollNumber = student.RollNumber.Trim();
                existingInvite.InvitationTokenHash = lookupHash;
                existingInvite.InvitationTokenSalt = string.Empty;
                existingInvite.ExpiresAt = expiresAt;
                existingInvite.InvitedByUserId = _userContext.UserId != Guid.Empty ? _userContext.UserId : existingInvite.InvitedByUserId;
                existingInvite.UpdatedAt = now;

                emailDispatchJobs.Add((normalizedEmail, existingInvite.FullName, activationUrl));

                results.Add(new StudentInvitationDto
                {
                    Id = existingInvite.Id,
                    Email = normalizedEmail,
                    FullName = existingInvite.FullName,
                    RollNumber = existingInvite.RollNumber,
                    BatchName = effectiveBatchName,
                    Semester = existingInvite.Semester,
                    Status = "Pending",
                    ActivationUrl = activationUrl,
                    ExpiresAt = expiresAt
                });
            }
            else
            {
                var invitation = new StudentInvitation
                {
                    Id = Guid.CreateVersion7(),
                    UniversityId = university?.Id,
                    CohortId = cohortId,
                    BatchName = effectiveBatchName,
                    ProgrammeId = request.ProgrammeId,
                    Semester = request.Semester,
                    Email = normalizedEmail,
                    FullName = student.FullName?.Trim(),
                    RollNumber = student.RollNumber?.Trim(),
                    InvitationTokenHash = lookupHash,
                    InvitationTokenSalt = string.Empty,
                    ExpiresAt = expiresAt,
                    Status = InvitationStatus.Pending,
                    InvitedByUserId = _userContext.UserId != Guid.Empty ? _userContext.UserId : Guid.Empty,
                    CreatedAt = now
                };

                invitationsToAdd.Add(invitation);
                emailDispatchJobs.Add((normalizedEmail, student.FullName, activationUrl));

                results.Add(new StudentInvitationDto
                {
                    Id = invitation.Id,
                    Email = normalizedEmail,
                    FullName = invitation.FullName,
                    RollNumber = invitation.RollNumber,
                    BatchName = effectiveBatchName,
                    Semester = invitation.Semester,
                    Status = "Pending",
                    ActivationUrl = activationUrl,
                    ExpiresAt = expiresAt
                });
            }
        }

        if (invitationsToAdd.Count > 0)
        {
            await _studentInvitationRepository.BulkAddAsync(invitationsToAdd, cancellationToken);
        }
        await _studentInvitationRepository.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        // Dispatches emails asynchronously (in background scope, error-tolerant)
        var scopeFactory = _serviceScopeFactory;
        var universityName = university?.Name ?? "SkillOS";
        var cohortBatchName = batchName ?? effectiveBatchName;

        _ = Task.Run(async () =>
        {
            using var scope = scopeFactory.CreateScope();
            var templateService = scope.ServiceProvider.GetRequiredService<INotificationTemplateService>();
            var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<InviteStudentsHandler>>();

            foreach (var job in emailDispatchJobs)
            {
                try
                {
                    var values = new Dictionary<string, object>
                    {
                        ["StudentName"] = job.FullName ?? "Student",
                        ["UniversityName"] = universityName,
                        ["BatchName"] = request.Semester.HasValue ? $"{cohortBatchName} · Semester {request.Semester}" : cohortBatchName,
                        ["Semester"] = request.Semester?.ToString() ?? "",
                        ["ActivationLink"] = job.ActivationUrl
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
                            job.Email,
                            job.FullName,
                            emailTemplate.Subject ?? $"Invitation to join {universityName} on SkillOS",
                            emailTemplate.Content,
                            cancellationToken: CancellationToken.None);
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Failed to send invitation email to {Email}", job.Email);
                }
            }
        });

        return results;
    }
}
