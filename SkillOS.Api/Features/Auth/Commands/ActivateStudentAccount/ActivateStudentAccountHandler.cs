using System;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Utilities;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Persistance.Common;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ActivateStudentAccount;

public class ActivateStudentAccountHandler : IRequestHandler<ActivateStudentAccountCommand, ErrorOr<LoginResponse>>
{
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IInstituteAdminInvitationRepository _instituteAdminInvitationRepository;
    private readonly IUniversityRepository _universityRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly ICohortMemberRepository _cohortMemberRepository;
    private readonly IInstructorRepository _instructorRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly ICohortRepository _cohortRepository;
    private readonly AppConfiguration _configuration;
    private readonly IStringLocalizer _localizer;

    public ActivateStudentAccountHandler(
        IStudentInvitationRepository studentInvitationRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IInstituteAdminInvitationRepository instituteAdminInvitationRepository,
        IUniversityRepository universityRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        ICohortMemberRepository cohortMemberRepository,
        IInstructorRepository instructorRepository,
        ICohortMentorRepository cohortMentorRepository,
        ICohortRepository cohortRepository,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _studentInvitationRepository = studentInvitationRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _instituteAdminInvitationRepository = instituteAdminInvitationRepository;
        _universityRepository = universityRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _cohortMemberRepository = cohortMemberRepository;
        _instructorRepository = instructorRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _cohortRepository = cohortRepository;
        _configuration = configuration;
        _localizer = localizer;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(
        ActivateStudentAccountCommand request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation(ErrorCodes.Institute.InviteTokenRequired, _localizer[ErrorCodes.Institute.InviteTokenRequired]);
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordTooShort, _localizer[ErrorCodes.Institute.InvitePasswordTooShort]);
        }

        if (!Regex.IsMatch(request.Password, "[A-Z]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordUppercase, _localizer[ErrorCodes.Institute.InvitePasswordUppercase]);
        }

        if (!Regex.IsMatch(request.Password, "[0-9]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordNumber, _localizer[ErrorCodes.Institute.InvitePasswordNumber]);
        }

        if (!Regex.IsMatch(request.Password, @"[!@#$%^&*(),.?"":{}|<>]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordSymbol, _localizer[ErrorCodes.Institute.InvitePasswordSymbol]);
        }

        var lookupHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(request.Token.Trim()))).ToLowerInvariant();

        var invitation = await _studentInvitationRepository.Get()
            .FirstOrDefaultAsync(si => si.InvitationTokenHash == lookupHash && !si.IsDeleted, cancellationToken);

        if (invitation == null)
        {
            var mentorInvitation = await _mentorInvitationRepository.Get()
                .FirstOrDefaultAsync(mi => mi.InvitationTokenHash == lookupHash && !mi.IsDeleted, cancellationToken);

            if (mentorInvitation == null)
            {
                var adminInvitation = await _instituteAdminInvitationRepository.Get()
                    .FirstOrDefaultAsync(ai => ai.InvitationTokenHash == lookupHash && !ai.IsDeleted, cancellationToken);

                if (adminInvitation == null)
                {
                    return Error.NotFound(ErrorCodes.Institute.InviteNotFound, _localizer[ErrorCodes.Institute.InviteNotFound]);
                }

                return await ActivateInstituteAdminInvitationAsync(adminInvitation, request, cancellationToken);
            }

            return await ActivateMentorInvitationAsync(mentorInvitation, request, cancellationToken);
        }

        var stateError = ValidateInvitationState(invitation.Status, invitation.ExpiresAt);
        if (stateError.HasValue)
        {
            return stateError.Value;
        }

        if (invitation.UniversityId.HasValue)
        {
            var cohort = await _cohortRepository.Get().Include(c => c.Programme).Include(c => c.University)
                .FirstOrDefaultAsync(c => c.Id == invitation.CohortId && c.IsActive, cancellationToken);
            if (cohort == null || cohort.UniversityId != invitation.UniversityId || cohort.University is not { IsActive: true } ||
                cohort.Programme is not { IsActive: true } || cohort.Programme.UniversityId != invitation.UniversityId ||
                cohort.ProgrammeId != invitation.ProgrammeId || invitation.Semester is null or < 1 ||
                (!cohort.Semesters.Contains(invitation.Semester.Value) && cohort.CurrentSemester != invitation.Semester) ||
                cohort.Status == CohortStatus.Cancelled || cohort.Status == CohortStatus.Completed)
                return Error.Validation("Courses.InvalidEnrollment", "Your institute needs to update this invitation's batch and semester.");
        }

        var now = DateTime.UtcNow;
        var (passwordHash, passwordSalt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var rawRefreshToken = JwtTokenGenerator.GenerateRefreshToken();
        var hashedRefreshToken = JwtTokenGenerator.HashRefreshToken(rawRefreshToken);

        var firstName = !string.IsNullOrWhiteSpace(request.FirstName)
            ? request.FirstName.Trim()
            : (!string.IsNullOrWhiteSpace(invitation.FullName) ? invitation.FullName.Trim().Split(' ', 2)[0] : null);

        var lastName = !string.IsNullOrWhiteSpace(request.LastName)
            ? request.LastName.Trim()
            : (!string.IsNullOrWhiteSpace(invitation.FullName) && invitation.FullName.Trim().Contains(' ') ? invitation.FullName.Trim().Split(' ', 2)[1] : null);

        var resolvedFullName = $"{firstName} {lastName}".Trim();
        if (string.IsNullOrWhiteSpace(resolvedFullName))
        {
            resolvedFullName = invitation.FullName ?? string.Empty;
        }

        await using var tx = await _userRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var claimed = await _studentInvitationRepository.Get()
                .Where(si => si.Id == invitation.Id &&
                             !si.IsDeleted &&
                             si.Status == InvitationStatus.Pending &&
                             si.ExpiresAt >= now)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(si => si.Status, InvitationStatus.Accepted)
                    .SetProperty(si => si.AcceptedAt, now)
                    .SetProperty(si => si.FullName, !string.IsNullOrWhiteSpace(resolvedFullName) ? resolvedFullName : invitation.FullName)
                    .SetProperty(si => si.UpdatedAt, now),
                    cancellationToken);

            if (claimed == 0)
            {
                await tx.RollbackAsync(cancellationToken);
                return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, _localizer[ErrorCodes.Institute.InviteAlreadyAccepted]);
            }

            var user = await _userRepository.Get()
                .AsTracking()
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Email == invitation.Email, cancellationToken);

            if (user == null)
            {
                user = new User
                {
                    Id = Guid.CreateVersion7(),
                    UserName = invitation.Email,
                    Email = invitation.Email,
                    PasswordHash = passwordHash,
                    PasswordSalt = passwordSalt,
                    LanguageCode = LanguageCodes.English,
                    IsActive = true,
                    RefreshToken = hashedRefreshToken,
                    RefreshTokenExpiresAt = refreshTokenExpiresAt
                };

                user.UserRoles.Add(new UserRole
                {
                    UserId = user.Id,
                    RoleId = SystemRoles.Learner
                });

                var learner = new Learner
                {
                    Id = Guid.CreateVersion7(),
                    UserId = user.Id,
                    FirstName = firstName,
                    LastName = lastName,
                    FullName = resolvedFullName,
                    UniversityId = invitation.UniversityId,
                    CohortId = invitation.CohortId,
                    OnboardingCompletedAt = now,
                    CreatedAt = now
                };

                await _userRepository.AddAsync(user, cancellationToken);
                await _learnerRepository.AddAsync(learner, cancellationToken);

                if (invitation.CohortId.HasValue)
                {
                    await _cohortMemberRepository.AddAsync(new CohortMember
                    {
                        Id = Guid.CreateVersion7(),
                        CohortId = invitation.CohortId.Value,
                        LearnerId = learner.Id,
                        Status = CohortMemberStatus.Active,
                        Semester = invitation.Semester,
                        JoinedAt = now,
                        IsActive = true,
                    }, cancellationToken);
                }
            }
            else
            {
                if (user.IsActive)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return Error.Conflict(
                        ErrorCodes.Institute.AccountAlreadyExists,
                        _localizer[ErrorCodes.Institute.AccountAlreadyExists]);
                }

                user.PasswordHash = passwordHash;
                user.PasswordSalt = passwordSalt;
                user.IsActive = true;
                user.RefreshToken = hashedRefreshToken;
                user.RefreshTokenExpiresAt = refreshTokenExpiresAt;

                if (!user.UserRoles.Any(ur => ur.RoleId == SystemRoles.Learner))
                {
                    user.UserRoles.Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = SystemRoles.Learner
                    });
                }

                var existingLearner = await _learnerRepository.Get().AsTracking().FirstOrDefaultAsync(l => l.UserId == user.Id, cancellationToken);
                if (existingLearner != null)
                {
                    if (!string.IsNullOrWhiteSpace(firstName)) existingLearner.FirstName = firstName;
                    if (!string.IsNullOrWhiteSpace(lastName)) existingLearner.LastName = lastName;
                    if (!string.IsNullOrWhiteSpace(resolvedFullName)) existingLearner.FullName = resolvedFullName;
                    existingLearner.UniversityId = invitation.UniversityId;
                    existingLearner.OnboardingCompletedAt ??= now;
                    if (invitation.CohortId.HasValue)
                    {
                        existingLearner.CohortId = invitation.CohortId;
                        await _cohortMemberRepository.Get()
                            .Where(m => m.LearnerId == existingLearner.Id && m.CohortId != invitation.CohortId.Value && m.Status == CohortMemberStatus.Active)
                            .ExecuteUpdateAsync(s => s.SetProperty(m => m.Status, CohortMemberStatus.Transferred)
                                .SetProperty(m => m.IsActive, false).SetProperty(m => m.LeftAt, now)
                                .SetProperty(m => m.TransferredToCohortId, invitation.CohortId), cancellationToken);
                        await _cohortMemberRepository.Get()
                            .Where(m => m.LearnerId == existingLearner.Id && m.CohortId == invitation.CohortId.Value && m.Status == CohortMemberStatus.Active)
                            .ExecuteUpdateAsync(s => s.SetProperty(m => m.Semester, invitation.Semester)
                                .SetProperty(m => m.IsActive, true).SetProperty(m => m.LeftAt, (DateTime?)null), cancellationToken);
                        var alreadyMember = await _cohortMemberRepository.Get()
                            .AnyAsync(m => m.CohortId == invitation.CohortId.Value && m.LearnerId == existingLearner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
                        if (!alreadyMember)
                        {
                            await _cohortMemberRepository.AddAsync(new CohortMember
                            {
                                Id = Guid.CreateVersion7(),
                                CohortId = invitation.CohortId.Value,
                                LearnerId = existingLearner.Id,
                                Status = CohortMemberStatus.Active,
                                Semester = invitation.Semester,
                                JoinedAt = now,
                                IsActive = true,
                            }, cancellationToken);
                        }
                    }
                    await _learnerRepository.UpdateAsync(existingLearner, cancellationToken);
                }
                else
                {
                    var learner = new Learner
                    {
                        Id = Guid.CreateVersion7(),
                        UserId = user.Id,
                        FirstName = firstName,
                        LastName = lastName,
                        FullName = resolvedFullName,
                        UniversityId = invitation.UniversityId,
                        CohortId = invitation.CohortId,
                        OnboardingCompletedAt = now,
                        CreatedAt = now
                    };
                    await _learnerRepository.AddAsync(learner, cancellationToken);

                    if (invitation.CohortId.HasValue)
                    {
                        await _cohortMemberRepository.AddAsync(new CohortMember
                        {
                            Id = Guid.CreateVersion7(),
                            CohortId = invitation.CohortId.Value,
                            LearnerId = learner.Id,
                            Status = CohortMemberStatus.Active,
                            Semester = invitation.Semester,
                            JoinedAt = now,
                            IsActive = true,
                        }, cancellationToken);
                    }
                }

                await _userRepository.UpdateAsync(user, cancellationToken);
            }

            await _studentInvitationRepository.Get()
                .Where(si => si.Id == invitation.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(si => si.UserId, user.Id), cancellationToken);

            await tx.CommitAsync(cancellationToken);

            return new LoginResponse
            {
                UserId = user.Id,
                Token = JwtTokenGenerator.GenerateToken(user),
                RefreshToken = rawRefreshToken,
                TokenExpiresAt = tokenExpiresAt,
                RefreshTokenExpiresAt = refreshTokenExpiresAt
            };
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private async Task<ErrorOr<LoginResponse>> ActivateMentorInvitationAsync(
        MentorInvitation invitation,
        ActivateStudentAccountCommand request,
        CancellationToken cancellationToken)
    {
        var stateError = ValidateInvitationState(invitation.Status, invitation.ExpiresAt);
        if (stateError.HasValue)
        {
            return stateError.Value;
        }

        var now = DateTime.UtcNow;
        var (passwordHash, passwordSalt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var rawRefreshToken = JwtTokenGenerator.GenerateRefreshToken();
        var hashedRefreshToken = JwtTokenGenerator.HashRefreshToken(rawRefreshToken);

        var firstName = !string.IsNullOrWhiteSpace(request.FirstName)
            ? request.FirstName.Trim()
            : (!string.IsNullOrWhiteSpace(invitation.FullName) ? invitation.FullName.Trim().Split(' ', 2)[0] : null);

        var lastName = !string.IsNullOrWhiteSpace(request.LastName)
            ? request.LastName.Trim()
            : (!string.IsNullOrWhiteSpace(invitation.FullName) && invitation.FullName.Trim().Contains(' ') ? invitation.FullName.Trim().Split(' ', 2)[1] : null);

        var resolvedFullName = $"{firstName} {lastName}".Trim();
        if (string.IsNullOrWhiteSpace(resolvedFullName))
        {
            resolvedFullName = invitation.FullName ?? invitation.Email.Split('@')[0];
        }

        await using var tx = await _userRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var claimed = await _mentorInvitationRepository.Get()
                .Where(mi => mi.Id == invitation.Id &&
                             !mi.IsDeleted &&
                             mi.Status == InvitationStatus.Pending &&
                             mi.ExpiresAt >= now)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(mi => mi.Status, InvitationStatus.Accepted)
                    .SetProperty(mi => mi.AcceptedAt, now)
                    .SetProperty(mi => mi.FullName, resolvedFullName)
                    .SetProperty(mi => mi.UpdatedAt, now),
                    cancellationToken);

            if (claimed == 0)
            {
                await tx.RollbackAsync(cancellationToken);
                return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, _localizer[ErrorCodes.Institute.InviteAlreadyAccepted]);
            }

            var targetRoleId = (invitation.CourseId.HasValue || (!invitation.CohortId.HasValue && !invitation.UniversityId.HasValue))
                ? SystemRoles.SkillOSMentor
                : SystemRoles.Instructor;

            var user = await _userRepository.Get()
                .AsTracking()
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Email == invitation.Email, cancellationToken);

            if (user == null)
            {
                user = new User
                {
                    Id = Guid.CreateVersion7(),
                    UserName = invitation.Email,
                    Email = invitation.Email,
                    PasswordHash = passwordHash,
                    PasswordSalt = passwordSalt,
                    LanguageCode = LanguageCodes.English,
                    UniversityId = invitation.UniversityId,
                    IsActive = true,
                    RefreshToken = hashedRefreshToken,
                    RefreshTokenExpiresAt = refreshTokenExpiresAt
                };

                user.UserRoles.Add(new UserRole
                {
                    UserId = user.Id,
                    RoleId = targetRoleId
                });

                await _userRepository.AddAsync(user, cancellationToken);
            }
            else
            {
                if (user.IsActive)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return Error.Conflict(
                        ErrorCodes.Institute.AccountAlreadyExists,
                        _localizer[ErrorCodes.Institute.AccountAlreadyExists]);
                }

                user.PasswordHash = passwordHash;
                user.PasswordSalt = passwordSalt;
                user.IsActive = true;
                user.UniversityId ??= invitation.UniversityId;
                user.RefreshToken = hashedRefreshToken;
                user.RefreshTokenExpiresAt = refreshTokenExpiresAt;

                if (!user.UserRoles.Any(ur => ur.RoleId == targetRoleId))
                {
                    user.UserRoles.Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = targetRoleId
                    });
                }

                await _userRepository.UpdateAsync(user, cancellationToken);
            }

            var instructor = invitation.InstructorId.HasValue
                ? await _instructorRepository.Get()
                    .FirstOrDefaultAsync(i => i.Id == invitation.InstructorId.Value && !i.IsDeleted, cancellationToken)
                : await _instructorRepository.Get()
                    .FirstOrDefaultAsync(i => i.UserId == user.Id && !i.IsDeleted, cancellationToken);

            if (instructor == null)
            {
                instructor = new Instructor
                {
                    Id = Guid.CreateVersion7(),
                    UserId = user.Id,
                    Name = resolvedFullName,
                    Title = targetRoleId == SystemRoles.SkillOSMentor ? "SkillOS Mentor" : "Faculty Mentor",
                    Bio = string.Empty,
                    IsVerified = true,
                    CreatedAt = now
                };
                await _instructorRepository.AddAsync(instructor, cancellationToken);
            }
            else
            {
                instructor.UserId ??= user.Id;
                if (!string.IsNullOrWhiteSpace(resolvedFullName))
                {
                    instructor.Name = resolvedFullName;
                }
                await _instructorRepository.UpdateAsync(instructor, cancellationToken);
            }

            if (invitation.CohortId.HasValue)
            {
                var cohortOpen = await _cohortRepository.Get()
                    .AnyAsync(c => c.Id == invitation.CohortId.Value &&
                                   !c.IsDeleted &&
                                   c.Status != CohortStatus.Cancelled &&
                                   c.Status != CohortStatus.Completed,
                        cancellationToken);

                if (cohortOpen)
                {
                    var alreadyAssigned = await _cohortMentorRepository.Get()
                        .AnyAsync(cm => cm.CohortId == invitation.CohortId.Value && cm.InstructorId == instructor.Id && !cm.IsDeleted, cancellationToken);

                    if (!alreadyAssigned)
                    {
                        await _cohortMentorRepository.AddAsync(new CohortMentor
                        {
                            Id = Guid.CreateVersion7(),
                            CohortId = invitation.CohortId.Value,
                            InstructorId = instructor.Id,
                            IsLead = false,
                            Semester = invitation.Semester,
                            AssignedAt = now,
                            CreatedAt = now
                        }, cancellationToken);
                    }
                }
            }

            await _mentorInvitationRepository.Get()
                .Where(mi => mi.Id == invitation.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(mi => mi.UserId, user.Id), cancellationToken);
            await tx.CommitAsync(cancellationToken);

            return new LoginResponse
            {
                UserId = user.Id,
                Token = JwtTokenGenerator.GenerateToken(user),
                RefreshToken = rawRefreshToken,
                TokenExpiresAt = tokenExpiresAt,
                RefreshTokenExpiresAt = refreshTokenExpiresAt
            };
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    /// <summary>
    /// Creates (or activates) the account an institute admin invitation was sent to, with the
    /// InstituteAdmin role and its university. An account that is already active never reaches here:
    /// the invite attached it directly, because this flow sets a password and must not overwrite one.
    /// </summary>
    private async Task<ErrorOr<LoginResponse>> ActivateInstituteAdminInvitationAsync(
        InstituteAdminInvitation invitation,
        ActivateStudentAccountCommand request,
        CancellationToken cancellationToken)
    {
        var stateError = ValidateInvitationState(invitation.Status, invitation.ExpiresAt);
        if (stateError.HasValue)
        {
            return stateError.Value;
        }

        var instituteActive = await _universityRepository.Get()
            .AnyAsync(u => u.Id == invitation.UniversityId && !u.IsDeleted && u.IsActive, cancellationToken);
        if (!instituteActive)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        var now = DateTime.UtcNow;
        var (passwordHash, passwordSalt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var rawRefreshToken = JwtTokenGenerator.GenerateRefreshToken();
        var hashedRefreshToken = JwtTokenGenerator.HashRefreshToken(rawRefreshToken);

        var resolvedFullName = $"{request.FirstName?.Trim()} {request.LastName?.Trim()}".Trim();
        if (string.IsNullOrWhiteSpace(resolvedFullName))
        {
            resolvedFullName = invitation.FullName;
        }

        await using var tx = await _userRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var claimed = await _instituteAdminInvitationRepository.Get()
                .Where(ai => ai.Id == invitation.Id &&
                             !ai.IsDeleted &&
                             ai.Status == InvitationStatus.Pending &&
                             ai.ExpiresAt >= now)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(ai => ai.Status, InvitationStatus.Accepted)
                    .SetProperty(ai => ai.AcceptedAt, now)
                    .SetProperty(ai => ai.FullName, resolvedFullName)
                    .SetProperty(ai => ai.UpdatedAt, now),
                    cancellationToken);

            if (claimed == 0)
            {
                await tx.RollbackAsync(cancellationToken);
                return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, _localizer[ErrorCodes.Institute.InviteAlreadyAccepted]);
            }

            var user = await _userRepository.Get()
                .AsTracking()
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Email == invitation.Email, cancellationToken);

            if (user == null)
            {
                user = new User
                {
                    Id = Guid.CreateVersion7(),
                    UserName = invitation.Email,
                    Email = invitation.Email,
                    Phone = invitation.Phone,
                    PasswordHash = passwordHash,
                    PasswordSalt = passwordSalt,
                    LanguageCode = LanguageCodes.English,
                    UniversityId = invitation.UniversityId,
                    IsActive = true,
                    RefreshToken = hashedRefreshToken,
                    RefreshTokenExpiresAt = refreshTokenExpiresAt
                };

                user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = SystemRoles.InstituteAdmin });
                await _userRepository.AddAsync(user, cancellationToken);
            }
            else
            {
                if (user.IsActive)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return Error.Conflict(
                        ErrorCodes.Institute.AccountAlreadyExists,
                        _localizer[ErrorCodes.Institute.AccountAlreadyExists]);
                }

                if (user.UniversityId.HasValue && user.UniversityId != invitation.UniversityId)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return Error.Conflict(
                        ErrorCodes.Institute.AccountBelongsToAnotherInstitute,
                        _localizer[ErrorCodes.Institute.AccountBelongsToAnotherInstitute]);
                }

                user.PasswordHash = passwordHash;
                user.PasswordSalt = passwordSalt;
                user.IsActive = true;
                user.UniversityId = invitation.UniversityId;
                user.Phone ??= invitation.Phone;
                user.RefreshToken = hashedRefreshToken;
                user.RefreshTokenExpiresAt = refreshTokenExpiresAt;

                if (!user.UserRoles.Any(ur => ur.RoleId == SystemRoles.InstituteAdmin))
                {
                    user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = SystemRoles.InstituteAdmin });
                }

                await _userRepository.UpdateAsync(user, cancellationToken);
            }

            await _instituteAdminInvitationRepository.Get()
                .Where(ai => ai.Id == invitation.Id)
                .ExecuteUpdateAsync(s => s.SetProperty(ai => ai.UserId, user.Id), cancellationToken);
            await tx.CommitAsync(cancellationToken);

            return new LoginResponse
            {
                UserId = user.Id,
                Token = JwtTokenGenerator.GenerateToken(user),
                RefreshToken = rawRefreshToken,
                TokenExpiresAt = tokenExpiresAt,
                RefreshTokenExpiresAt = refreshTokenExpiresAt
            };
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private Error? ValidateInvitationState(InvitationStatus status, DateTime expiresAt)
    {
        if (status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, _localizer[ErrorCodes.Institute.InviteAlreadyAccepted]);
        }

        if (status == InvitationStatus.Revoked)
        {
            return Error.Forbidden(ErrorCodes.Institute.InviteRevoked, _localizer[ErrorCodes.Institute.InviteRevoked]);
        }

        if (expiresAt < DateTime.UtcNow)
        {
            return Error.Validation(ErrorCodes.Institute.InviteExpired, _localizer[ErrorCodes.Institute.InviteExpired]);
        }

        return null;
    }
}
