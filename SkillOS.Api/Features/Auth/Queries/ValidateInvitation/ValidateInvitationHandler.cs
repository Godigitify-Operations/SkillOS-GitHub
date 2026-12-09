using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Queries.ValidateInvitation;

public class ValidateInvitationHandler : IRequestHandler<ValidateInvitationQuery, ErrorOr<ValidateInvitationResponseDto>>
{
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;

    public ValidateInvitationHandler(
        IStudentInvitationRepository studentInvitationRepository,
        IMentorInvitationRepository mentorInvitationRepository)
    {
        _studentInvitationRepository = studentInvitationRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
    }

    public async Task<ErrorOr<ValidateInvitationResponseDto>> Handle(
        ValidateInvitationQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation(ErrorCodes.Institute.InviteTokenRequired, "Invitation token is required.");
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
                return Error.NotFound(ErrorCodes.Institute.InviteNotFound, "The invitation link is invalid or does not exist.");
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

    private static Error? ValidateInvitationState(InvitationStatus status, DateTime expiresAt)
    {
        if (status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, "This invitation has already been accepted. Please sign in to your account.");
        }

        if (status == InvitationStatus.Revoked)
        {
            return Error.Forbidden(ErrorCodes.Institute.InviteRevoked, "This invitation has been revoked by the institution.");
        }

        if (expiresAt < DateTime.UtcNow)
        {
            return Error.Validation(ErrorCodes.Institute.InviteExpired, "This invitation link has expired. Please ask your institution administrator to resend it.");
        }

        return null;
    }
}
