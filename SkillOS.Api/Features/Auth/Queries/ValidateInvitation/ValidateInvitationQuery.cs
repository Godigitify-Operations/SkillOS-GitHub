using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteStudents.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.ValidateInvitation;

public class ValidateInvitationQuery : IRequest<ErrorOr<ValidateInvitationResponseDto>>
{
    public string Token { get; set; } = string.Empty;
}
