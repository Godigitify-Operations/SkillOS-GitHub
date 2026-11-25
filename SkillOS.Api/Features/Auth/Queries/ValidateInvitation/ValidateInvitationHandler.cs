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

    public ValidateInvitationHandler(IStudentInvitationRepository studentInvitationRepository)
    {
        _studentInvitationRepository = studentInvitationRepository;
    }

    public async Task<ErrorOr<ValidateInvitationResponseDto>> Handle(
        ValidateInvitationQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation("TOKEN_REQUIRED", "Invitation token is required.");
        }

        var lookupHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(request.Token.Trim()))).ToLowerInvariant();

        var invitation = await _studentInvitationRepository.Get()
            .Include(si => si.University)
            .FirstOrDefaultAsync(si => si.InvitationTokenHash == lookupHash && !si.IsDeleted, cancellationToken);

        if (invitation == null)
        {
            return Error.NotFound(ErrorCodes.Institute.InviteNotFound, "The invitation link is invalid or does not exist.");
        }

        if (invitation.Status == InvitationStatus.Accepted)
        {
            return Error.Conflict(ErrorCodes.Institute.InviteAlreadyAccepted, "This invitation has already been accepted. Please sign in to your account.");
        }

        if (invitation.Status == InvitationStatus.Revoked)
        {
            return Error.Forbidden(ErrorCodes.Institute.InviteRevoked, "This invitation has been revoked by the institution.");
        }

        if (invitation.ExpiresAt < DateTime.UtcNow)
        {
            return Error.Validation(ErrorCodes.Institute.InviteExpired, "This invitation link has expired. Please ask your institution administrator to resend it.");
        }

        return new ValidateInvitationResponseDto
        {
            FullName = invitation.FullName ?? string.Empty,
            Email = invitation.Email,
            UniversityName = invitation.University?.Name ?? "University",
            UniversityLogoUrl = invitation.University?.LogoUrl,
            BatchName = invitation.BatchName
        };
    }
}
