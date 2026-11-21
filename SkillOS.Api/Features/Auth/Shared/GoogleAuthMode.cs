namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// Which screen the person pressed "Continue with Google" on.
///
/// It changes one thing: what happens when the Google address already has an account. From /signin
/// that is the success case — sign them in. From /register it is the failure case, the same "an
/// account already exists" the six-digit flow answers with, because somebody filling in a
/// create-account form and being silently signed into an account they forgot they had is a
/// surprise, not a convenience.
///
/// The mode is chosen when the authorization URL is minted and travels inside the signed
/// <c>state</c> parameter, so the callback cannot be talked into the other branch by a caller who
/// simply posts a different value. See <see cref="GoogleOAuthState"/>.
///
/// Persisted nowhere, so the numbers carry no compatibility obligation.
/// </summary>
public enum GoogleAuthMode
{
    SignIn = 1,
    Register = 2,
}
