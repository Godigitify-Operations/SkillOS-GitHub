using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutes;

public class GetAdminInstitutesQuery : IRequest<ErrorOr<PagedResult<AdminInstituteListItemDto>>>
{
    /// <summary>Matches name, short name, code or city.</summary>
    public string? Search { get; set; }

    public string? Name { get; set; }

    public string? Code { get; set; }

    public string? State { get; set; }

    /// <summary>active · pending · none — see <see cref="AdminStatusFilter"/>.</summary>
    public string? AdminStatus { get; set; }

    public int? MinStudents { get; set; }
    public int? MaxStudents { get; set; }

    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
