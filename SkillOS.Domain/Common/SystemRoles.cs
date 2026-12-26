using System;

namespace SkillOS.Domain.Common;

/// <summary>
/// Roles the code assigns by id: the seeded admin gets <see cref="Administrator"/>, every
/// self-service signup gets <see cref="Learner"/>. Fixed Guids shared with the seed — EF diffs
/// HasData against them, so a changed value deletes the role and its permission rows.
/// </summary>
public static class SystemRoles
{
    public static readonly Guid Administrator = new("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3");

    public static readonly Guid Learner = new("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824");

    public static readonly Guid InstituteAdmin = new("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50");

    public static readonly Guid Instructor = new("5a8d1c73-9e42-4b6f-a315-7c2e9f04b618");

    public static readonly Guid SkillOSMentor = new("8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70");
}
