using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Programmes.DTOs;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammeLookups;

public class GetProgrammeLookupsQuery : IRequest<ErrorOr<ProgrammeLookupsDto>>
{
}
