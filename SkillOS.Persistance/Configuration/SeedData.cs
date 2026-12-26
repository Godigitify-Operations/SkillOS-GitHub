using SkillOS.Domain.Common;

namespace SkillOS.Persistance.Configuration;

/// <summary>
/// Fixed seed keys and timestamp. Must stay constant — EF diffs HasData against them and a changed
/// value deletes and re-inserts the seed rows. The admin → role → permissions chain is the only way
/// into a fresh database.
/// </summary>
internal static class SeedData
{
    public static readonly DateTime SeedDate = new(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public static readonly Guid AdminUserId = new("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1");

    /// <summary>Aliases for <see cref="SystemRoles"/>.</summary>
    public static readonly Guid AdminRoleId = SystemRoles.Administrator;
    public static readonly Guid LearnerRoleId = SystemRoles.Learner;
    public static readonly Guid InstituteAdminRoleId = SystemRoles.InstituteAdmin;
    public static readonly Guid InstructorRoleId = SystemRoles.Instructor;
    public static readonly Guid SkillOSMentorRoleId = SystemRoles.SkillOSMentor;
}
