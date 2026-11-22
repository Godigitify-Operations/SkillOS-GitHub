using System;

namespace SkillOS.Api.Attributes;

/// <summary>
/// Requires a valid JWT but no menu permission. Only for endpoints that act on the caller and read
/// the caller from UserContext — never honour a request-supplied id behind this attribute.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false)]
public class SkillOSAuthenticatedAttribute : Attribute
{
}
