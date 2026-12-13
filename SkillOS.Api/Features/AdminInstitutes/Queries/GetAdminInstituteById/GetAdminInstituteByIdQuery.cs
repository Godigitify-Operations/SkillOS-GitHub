using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstituteById;

public class GetAdminInstituteByIdQuery : IRequest<ErrorOr<AdminInstituteDetailDto>>
{
    public Guid Id { get; set; }
}
