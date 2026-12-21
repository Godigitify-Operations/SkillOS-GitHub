using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Programmes.DTOs;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammeById;

public record GetProgrammeByIdQuery(int Id) : IRequest<ErrorOr<ProgrammeTableRowDto>>;
