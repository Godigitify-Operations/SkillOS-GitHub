using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesSummary;

public class GetAdminInstitutesSummaryQuery : IRequest<ErrorOr<AdminInstitutesSummaryDto>>
{
    /// <summary>IANA zone "this month" is counted in, e.g. "Asia/Kolkata". Defaults to the business zone.</summary>
    public string? TimeZone { get; set; }
}
