using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Registration.Commands.RegisterLearner;

/// <summary>
/// The public register form. Deliberately not UserCommandBase: that carries RoleIds, and an
/// anonymous caller could post the Administrator role id. The handler chooses the role.
/// </summary>
public class RegisterLearnerCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    /// <summary>Optional; derived from FirstName and LastName when omitted.</summary>
    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string Password { get; set; } = string.Empty;

    /// <summary>From verification/verify on the Email channel. Required.</summary>
    public Guid EmailVerificationToken { get; set; }

    public bool AgreeTerms { get; set; }

    /// <summary>Optional while there is no SMS provider. A token that is supplied is still checked.</summary>
    public Guid? PhoneVerificationToken { get; set; }

    public string? SignUpProvider { get; set; }

    public string GetResolvedFullName()
    {
        var combined = $"{FirstName?.Trim()} {LastName?.Trim()}".Trim();
        if (!string.IsNullOrWhiteSpace(combined))
        {
            return combined;
        }

        return FullName?.Trim() ?? string.Empty;
    }
}
