using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteDashboard.DTOs;

namespace SkillOS.Api.Features.InstituteDashboard.Queries.GetInstituteDashboard;

public sealed record GetInstituteDashboardQuery : IRequest<ErrorOr<InstituteDashboardDto>>;
