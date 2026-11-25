using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.ActivateStudentAccount;

public class ActivateStudentAccountCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string Token { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
}
