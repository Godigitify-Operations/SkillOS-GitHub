using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.UpdateAdminInstitute;

public class UpdateAdminInstituteCommand : IRequest<ErrorOr<AdminInstituteDetailDto>>, IInstituteFields
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? ShortName { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Country { get; set; } = "India";
    public string State { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string? Aliases { get; set; }
    public string? LogoUrl { get; set; }
}
