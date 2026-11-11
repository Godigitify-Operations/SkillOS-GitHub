using System;
using ErrorOr;
using SkillOS.Api.Features.Users.DTOs;
using MediatR;

namespace SkillOS.Api.Features.Registration.Commands.RegisterLearner;

/// <summary>
/// Everything the public register form collects, plus the tokens proving two of those fields.
///
/// **It deliberately does not derive from <c>UserCommandBase</c>.** That base carries
/// <c>RoleIds</c>, and FastEndpoints binds a command straight from the request body — so an
/// anonymous caller posting the Administrator role id, a constant that is in the repository, would
/// hand themselves every permission in the system. The role for a self-service signup is decided by
/// the handler and is not a field anybody can send.
/// </summary>
public class RegisterLearnerCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    /// <summary>
    /// Optional legacy/fallback field; derived automatically from FirstName and LastName if omitted.
    /// </summary>
    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    // No Location. It is a profile field, not an identity one — Learner.Location still exists and is
    // filled in afterwards. Signup asks for the four things an account cannot be created without, and
    // the city somebody is sitting in is not one of them.

    public string Password { get; set; } = string.Empty;

    /// <summary>
    /// From <c>POST /api/auth/verification/verify</c> on the Email channel. Required: an account is
    /// recovered through its email address, so an unverified one is an account nobody can get back.
    /// </summary>
    public Guid EmailVerificationToken { get; set; }

    /// <summary>
    /// Explicit agreement to the Learner Terms of Service and Privacy Policy. Required.
    /// </summary>
    public bool AgreeTerms { get; set; }

    /// <summary>
    /// The same for the phone number. Optional today because no SMS provider exists to deliver a
    /// phone code — see <c>VerificationOptions.RequirePhoneVerification</c>. A token supplied here
    /// is still checked; "optional" means it may be absent, not that a bad one is ignored.
    /// </summary>
    public Guid? PhoneVerificationToken { get; set; }

    /// <summary>
    /// Resolves full name from explicit FullName or combined FirstName and LastName.
    /// </summary>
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
