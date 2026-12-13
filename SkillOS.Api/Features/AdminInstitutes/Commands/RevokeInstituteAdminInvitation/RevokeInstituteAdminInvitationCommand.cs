using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.RevokeInstituteAdminInvitation;

public class RevokeInstituteAdminInvitationCommand : IRequest<ErrorOr<Success>>
{
    /// <summary>The institute, from the route.</summary>
    public Guid Id { get; set; }

    public Guid InvitationId { get; set; }
}
