using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.InviteInstituteAdmin;

public class InviteInstituteAdminCommand
    : InstituteAdminInviteCommandBase, IRequest<ErrorOr<InstituteAdminInviteResultDto>>, IInstituteAdminInviteFields
{
    /// <summary>The institute, from the route.</summary>
    public Guid Id { get; set; }

    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
}
