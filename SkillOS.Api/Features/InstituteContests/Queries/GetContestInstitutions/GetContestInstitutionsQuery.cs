using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestInstitutions;

public sealed record GetContestInstitutionsQuery : IRequest<ErrorOr<IReadOnlyList<ContestInstitutionOptionDto>>>;
