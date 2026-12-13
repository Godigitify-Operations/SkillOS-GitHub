using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Queries.ValidateInvitation;

public class ValidateInvitationHandler : IRequestHandler<ValidateInvitationQuery, ErrorOr<ValidateInvitationResponseDto>>
{
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IInstituteAdminInvitationRepository _instituteAdminInvitationRepository;
    private readonly IStringLocalizer _localizer;

    public ValidateInvitationHandler(
        IStudentInvitationRepository studentInvitationRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IInstituteAdminInvitationRepository instituteAdminInvitationRepository,
        IStringLocalizer localizer)
    {
        _studentInvitationRepository = studentInvitationRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _instituteAdminInvitationRepository = instituteAdminInvitationRepository;
        _localizer = localizer;
    }

    public async Task<ErrorOr<ValidateInvitationResponseDto>> Handle(
        ValidateInvitationQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation(ErrorCodes.Institute.InviteTokenRequired, _localizer[ErrorCodes.Institute.InviteTokenRequired]);
        }

        var lookupHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(request.Token.Trim()))).ToLowerInvariant();

        var invitation = await _studentInvitationRepository.Get()
            .Include(si => si.University)
            .FirstOrDefaultAsync(si => si.InvitationTokenHash == lookupHash && !si.IsDeleted, cancellationToken);

        if (invitation == null)
        {
            var mentorInvitation = await _mentorInvitationRepository.Get()
                .Include(mi => mi.University)
                .Include(mi => mi.Cohort)
                .FirstOrDefaultAsync(mi => mi.InvitationTokenHash == lookupHash && !mi.IsDeleted, cancellationToken);

            if (mentorInvitation == null)
            {
                var adminInvitation = await _instituteAdminInvitationRepository.Get()
                    .Include(ai => ai.University)
                    .FirstOrDefaultAsync(ai => ai.InvitationTokenHash == lookupHash && !ai.IsDeleted, cancellationToken);

                if (adminInvitation == null)
                {
                    return Error.NotFound(ErrorCodes.Institute.InviteNotFound, _localizer[ErrorCodes.Institute.InviteNotFound]);
                }

                var adminStateError = ValidateInvitationState(adminInvitation.Status, adminInvitation.ExpiresAt);
                if (adminStateError.HasValue)
                {
                    return adminStateError.Value;
                }

                return new ValidateInvitationResponseDto
                {
                    FullName = adminInvitation.FullName,
                    Email = adminInvitation.Email,
                    UniversityName = adminInvitation.University?.Name ?? "SkillOS",
                    UniversityLogoUrl = adminInvitation.University?.LogoUrl,
                    RoleType = "InstituteAdmin"
                };
            }

            var mentorStateError = ValidateInvitationState(mentorInvitation.Status, mentorInvitation.ExpiresAt);
            if (mentorStateError.HasValue)
            {
                return mentorStateError.Value;
            }

            return new ValidateInvitationResponseDto
            {
                FullName = mentorInvitation.FullName ?? string.Empty,
                Email = mentorInvitation.Email,
                UniversityName = mentorInvitation.University?.Name ?? "SkillOS",
                UniversityLogoUrl = mentorInvitation.University?.LogoUrl,
                BatchName = mentorInvitation.Cohort?.Name,
                RoleType = "Mentor"
            };
        }

        var studentStateError = ValidateInvitationState(invitation.Status, invitation.ExpiresAt);
        if (studentStateError.HasValue)
        {
            return studentStateError.Value;
        }

        return new ValidateInvitationResponseDto
        {
            FullName = invitation.FullName ?? string.Empty,
            Email = invitation.Email,
            UniversityName = invitation.University?.Name ?? "SkillOS",
            UniversityLogoUrl = invitation.University?.LogoUrl,
            BatchName = invitation.BatchName
        };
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
