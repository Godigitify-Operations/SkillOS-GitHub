using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed class GetPublicSkillPassportQuery : IRequest<ErrorOr<SkillPassportResponse>>
{
    public string Handle { get; set; } = string.Empty;
}
