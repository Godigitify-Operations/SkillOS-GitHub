namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>The values the Institutes list's admin-status filter accepts.</summary>
public static class AdminStatusFilter
{
    /// <summary>At least one admin account is active.</summary>
    public const string Active = "active";

    /// <summary>No active admin yet, but an invitation is waiting.</summary>
    public const string Pending = "pending";

    /// <summary>Neither — the institute has nobody to run it.</summary>
    public const string None = "none";

    public static readonly string[] All = [Active, Pending, None];
}
