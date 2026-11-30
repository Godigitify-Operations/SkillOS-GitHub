namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// Which screen started the Google flow. Decides what an existing account means: sign in from
/// /signin, USER_002 from /register. Travels in the signed state. Not persisted.
/// </summary>
public enum GoogleAuthMode
{
    SignIn = ExternalAuthMode.SignIn,
    Register = ExternalAuthMode.Register,
}
