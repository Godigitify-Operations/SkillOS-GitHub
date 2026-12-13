using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.CreateAdminInstitute;

public class CreateAdminInstituteCommand : InstituteAdminInviteCommandBase, IRequest<ErrorOr<CreateAdminInstituteResultDto>>, IInstituteFields
{
    public string Name { get; set; } = string.Empty;
    public string? ShortName { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Country { get; set; } = "India";
    public string State { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string? Aliases { get; set; }
    public string? LogoUrl { get; set; }

    /// <summary>Admins to invite with the institute. Empty creates it with nobody to run it yet.</summary>
    public List<InstituteAdminInviteInputDto> Admins { get; set; } = [];
}
