using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetMySkillPassport;

public sealed record GetMySkillPassportQuery : IRequest<ErrorOr<SkillPassportResponse>>;
