using System;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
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
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly ICohortMemberRepository _cohortMemberRepository;
    private readonly IInstructorRepository _instructorRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly AppConfiguration _configuration;

    public ActivateStudentAccountHandler(
        IStudentInvitationRepository studentInvitationRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        ICohortMemberRepository cohortMemberRepository,
        IInstructorRepository instructorRepository,
        ICohortMentorRepository cohortMentorRepository,
        AppConfiguration configuration)
    {
        _studentInvitationRepository = studentInvitationRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _cohortMemberRepository = cohortMemberRepository;
        _instructorRepository = instructorRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _configuration = configuration;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(
        ActivateStudentAccountCommand request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation("TOKEN_REQUIRED", "Invitation token is required.");
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
        {
            return Error.Validation("PASSWORD_TOO_SHORT", "Password must be at least 8 characters long.");
        }

        if (!Regex.IsMatch(request.Password, "[A-Z]"))
        {
            return Error.Validation("PASSWORD_UPPERCASE", "Password must contain at least one uppercase letter.");
        }

        if (!Regex.IsMatch(request.Password, "[0-9]"))
        {
            return Error.Validation("PASSWORD_NUMBER", "Password must contain at least one number.");
        }

        if (!Regex.IsMatch(request.Password, @"[!@#$%^&*(),.?"":{}|<>]"))
        {
            return Error.Validation("PASSWORD_SYMBOL", "Password must contain at least one special character / symbol.");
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
                return Error.NotFound(ErrorCodes.Institute.InviteNotFound, "The invitation link is invalid or does not exist.");
            }

            return await ActivateMentorInvitationAsync(mentorInvitation, request, cancellationToken);
        }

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
            resolvedFullName = invitation.FullName ?? string.Empty;
        }

        await using var tx = await _userRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var user = await _userRepository.Get()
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
                        JoinedAt = now,
                        IsActive = true,
                    }, cancellationToken);
                }
            }
            else
            {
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

                var existingLearner = await _learnerRepository.Get().FirstOrDefaultAsync(l => l.UserId == user.Id, cancellationToken);
                if (existingLearner != null)
                {
                    if (!string.IsNullOrWhiteSpace(firstName)) existingLearner.FirstName = firstName;
                    if (!string.IsNullOrWhiteSpace(lastName)) existingLearner.LastName = lastName;
                    if (!string.IsNullOrWhiteSpace(resolvedFullName)) existingLearner.FullName = resolvedFullName;
                    existingLearner.UniversityId = invitation.UniversityId;
                    if (invitation.CohortId.HasValue)
                    {
                        existingLearner.CohortId = invitation.CohortId;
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
                                JoinedAt = now,
                                IsActive = true,
                            }, cancellationToken);
                        }
                    }
                    await _learnerRepository.UpdateAsync(existingLearner, cancellationToken);
                }

                await _userRepository.UpdateAsync(user, cancellationToken);
            }

            if (!string.IsNullOrWhiteSpace(resolvedFullName))
            {
                invitation.FullName = resolvedFullName;
            }

            invitation.Status = InvitationStatus.Accepted;
            invitation.AcceptedAt = now;
            invitation.UserId = user.Id;

            await _studentInvitationRepository.UpdateAsync(invitation, cancellationToken);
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
            var user = await _userRepository.Get()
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
                    RoleId = SystemRoles.Instructor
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
                        "An active account already exists for this email. Please sign in.");
                }

                user.PasswordHash = passwordHash;
                user.PasswordSalt = passwordSalt;
                user.IsActive = true;
                user.UniversityId ??= invitation.UniversityId;
                user.RefreshToken = hashedRefreshToken;
                user.RefreshTokenExpiresAt = refreshTokenExpiresAt;

                if (!user.UserRoles.Any(ur => ur.RoleId == SystemRoles.Instructor))
                {
                    user.UserRoles.Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = SystemRoles.Instructor
                    });
                }

                await _userRepository.UpdateAsync(user, cancellationToken);
            }

            var instructor = await _instructorRepository.Get()
                .FirstOrDefaultAsync(i => i.UserId == user.Id && !i.IsDeleted, cancellationToken);

            if (instructor == null)
            {
                instructor = new Instructor
                {
                    Id = Guid.CreateVersion7(),
                    UserId = user.Id,
                    Name = resolvedFullName,
                    Title = "Faculty Mentor",
                    Bio = string.Empty,
                    IsVerified = true,
                    CreatedAt = now
                };
                await _instructorRepository.AddAsync(instructor, cancellationToken);
            }
            else if (!string.IsNullOrWhiteSpace(resolvedFullName))
            {
                instructor.Name = resolvedFullName;
                await _instructorRepository.UpdateAsync(instructor, cancellationToken);
            }

            var alreadyAssigned = await _cohortMentorRepository.Get()
                .AnyAsync(cm => cm.CohortId == invitation.CohortId && cm.InstructorId == instructor.Id && !cm.IsDeleted, cancellationToken);

            if (!alreadyAssigned)
            {
                await _cohortMentorRepository.AddAsync(new CohortMentor
                {
                    Id = Guid.CreateVersion7(),
                    CohortId = invitation.CohortId,
                    InstructorId = instructor.Id,
                    IsLead = false,
                    AssignedAt = now,
                    CreatedAt = now
                }, cancellationToken);
            }

            invitation.FullName = resolvedFullName;
            invitation.Status = InvitationStatus.Accepted;
            invitation.AcceptedAt = now;
            invitation.UserId = user.Id;

            await _mentorInvitationRepository.UpdateAsync(invitation, cancellationToken);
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

    private static Error? ValidateInvitationState(InvitationStatus status, DateTime expiresAt)
    {
        if (status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, "This invitation has already been accepted. Please sign in.");
        }

        if (status == InvitationStatus.Revoked)
        {
            return Error.Forbidden(ErrorCodes.Institute.InviteRevoked, "This invitation has been revoked.");
        }

        if (expiresAt < DateTime.UtcNow)
        {
            return Error.Validation(ErrorCodes.Institute.InviteExpired, "This invitation link has expired.");
        }

        return null;
    }
}
