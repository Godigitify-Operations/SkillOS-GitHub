using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.ResendInstituteAdminInvitation;

public class ResendInstituteAdminInvitationCommand : IRequest<ErrorOr<InstituteAdminInviteResultDto>>
{
    /// <summary>The institute, from the route.</summary>
    public Guid Id { get; set; }

    public Guid InvitationId { get; set; }

    public int ExpiresInDays { get; set; } = InstituteAdminInviteHelper.DefaultExpiryDays;
}
