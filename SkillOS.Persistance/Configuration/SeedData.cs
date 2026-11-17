using SkillOS.Domain.Common;

namespace SkillOS.Persistance.Configuration;

/// <summary>
/// Fixed identifiers and timestamp shared by the seeding entity configurations.
///
/// These MUST be stable constants, not generated values — EF Core diffs HasData against these keys
/// on every migration, so a new Guid/DateTime here would emit a delete+insert of the seed rows.
///
/// Because there is no super-admin bypass in this system, the seed is what makes a fresh database
/// usable at all: it wires the admin user to a role that holds every permission. Break that chain
/// and nobody can reach a protected endpoint.
/// </summary>
internal static class SeedData
{
    public static readonly DateTime SeedDate = new(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public static readonly Guid AdminUserId = new("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1");
    public static readonly Guid InstituteAdminUserId = new("c2e5b3f1-7e2b-4d8c-8d4e-6b9e3f1c85d2");

    /// <summary>
    /// Aliases for <see cref="SystemRoles"/>, which is where these now live.
    ///
    /// They had to move: this class is internal to Persistance, and the registration handler in the
    /// API assigns the Learner role by id. Kept as aliases rather than replaced at every call site
    /// so the seeding configurations still read the way the rest of this folder does.
    /// </summary>
    public static readonly Guid AdminRoleId = SystemRoles.Administrator;
    public static readonly Guid LearnerRoleId = SystemRoles.Learner;
    public static readonly Guid InstituteAdminRoleId = SystemRoles.InstituteAdmin;
}
