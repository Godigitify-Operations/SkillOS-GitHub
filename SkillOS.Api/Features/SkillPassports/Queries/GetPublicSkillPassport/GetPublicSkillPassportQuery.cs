using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed record GetPublicSkillPassportQuery(string Handle) : IRequest<ErrorOr<SkillPassportResponse>>;
