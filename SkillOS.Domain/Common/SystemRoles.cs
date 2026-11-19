using System;

namespace SkillOS.Domain.Common;

/// <summary>
/// Roles the application itself refers to by id.
///
/// Most roles are data an administrator creates and the code never names. These two are different:
/// something in the code has to assign them. <c>UserRoleConfiguration</c> binds the seeded admin to
/// <see cref="Administrator"/>, and the registration handler assigns <see cref="Learner"/> to every
/// self-service signup — a caller cannot choose its own role, which is the whole reason public
/// registration is not the admin create-user endpoint.
///
/// These live in Domain rather than in <c>SeedData</c> (which is internal to Persistance) so the
/// seed and the code that assigns the role read the same constant. Two copies of a Guid is one
/// typo away from a role grant that silently matches nothing.
///
/// They are fixed constants for the same reason every other seed key is: EF Core diffs
/// <c>HasData</c> against them on every migration, so a generated value would emit a
/// delete-and-reinsert of the role — and take its permission rows with it.
/// </summary>
public static class SystemRoles
{
    public static readonly Guid Administrator = new("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3");

    public static readonly Guid Learner = new("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824");

    public static readonly Guid InstituteAdmin = new("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50");
}
