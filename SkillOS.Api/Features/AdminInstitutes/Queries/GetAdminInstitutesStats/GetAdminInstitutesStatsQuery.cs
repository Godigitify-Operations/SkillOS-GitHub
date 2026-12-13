using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesStats;

public class GetAdminInstitutesStatsQuery : IRequest<ErrorOr<AdminInstitutesStatsDto>>
{
}
