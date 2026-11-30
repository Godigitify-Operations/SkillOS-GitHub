namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// Which screen started the external OAuth flow. Decides what an existing account means: sign in from
/// /signin, USER_002 from /register. Travels in the signed state. Not persisted.
/// </summary>
public enum ExternalAuthMode
{
    SignIn = 1,
    Register = 2,
}
