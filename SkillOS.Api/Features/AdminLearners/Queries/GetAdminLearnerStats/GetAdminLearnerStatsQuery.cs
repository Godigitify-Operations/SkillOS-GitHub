using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminLearners.DTOs;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerStats;

public class GetAdminLearnerStatsQuery : IRequest<ErrorOr<AdminLearnerStatsDto>>
{
    /// <summary>IANA zone the months are counted in, e.g. "Asia/Kolkata". Defaults to the business zone.</summary>
    public string? TimeZone { get; set; }
}
