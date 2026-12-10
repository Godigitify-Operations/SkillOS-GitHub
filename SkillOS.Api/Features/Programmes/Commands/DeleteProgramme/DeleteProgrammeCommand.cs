using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Programmes.Commands.DeleteProgramme;

public class DeleteProgrammeCommand : IRequest<ErrorOr<Success>>
{
    public int Id { get; set; }
}
