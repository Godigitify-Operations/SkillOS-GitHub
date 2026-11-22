using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Institutions.DTOs;

namespace SkillOS.Api.Features.Institutions.Queries.GetInstitutions;

public class GetInstitutionsQuery : IRequest<ErrorOr<InstitutionsResponseDto>>
{
    /// <summary>Search text, bound from <c>?q=</c>.</summary>
    public string? Q { get; set; }
    public int Limit { get; set; } = 30;
}
