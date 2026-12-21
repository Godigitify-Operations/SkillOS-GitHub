using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.AdminLearners.Commands.UpdateAdminLearnerRollNumber;

public sealed class UpdateAdminLearnerRollNumberCommand : IRequest<ErrorOr<Success>>
{
    public Guid Id { get; set; }
    public string? RollNumber { get; set; }
}
