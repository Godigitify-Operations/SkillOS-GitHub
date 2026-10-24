using System;

namespace SkillOS.Api.Attributes;

/// <summary>
/// Declares that an endpoint requires a valid JWT but no particular menu permission.
/// Enforced by <see cref="PreProcessors.AuthenticationPreprocessor"/>, which validates the token,
/// rejects inactive accounts, and populates <see cref="Domain.Common.UserContext"/> — then stops,
/// running no permission check.
///
/// This is the "any signed-in user, acting on themselves" tier. Use it ONLY for endpoints that are
/// scoped to the caller's own identity and resolve that identity from UserContext rather than from
/// the request. A request-supplied Id must never be honoured behind this attribute — that would let
/// any authenticated user read another user's data with no permission check at all.
///
/// For everything else use <see cref="SkillOSAccessAttribute"/>. An endpoint with NEITHER
/// attribute remains fully anonymous.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false)]
public class SkillOSAuthenticatedAttribute : Attribute
{
}
