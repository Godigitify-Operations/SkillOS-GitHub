using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.User;

/// <summary>
/// The learner's own profile, one row per <see cref="User"/> that registered as one.
///
/// A separate table rather than more columns on <c>User</c>. <c>User</c> is identity — who you are
/// when you authenticate — and it is shared by every kind of account this system will hold: the
/// seeded administrator has no full name and no location, and never will. Widening it means every
/// non-learner row carries columns that are permanently null, and the first learner-shaped field
/// (a target role, an education stage, a learning language) makes that worse rather than better.
/// This row is where that growth goes.
///
/// It is created in the SAME <c>SaveChanges</c> as the user and its role assignment, so a learner
/// account cannot exist without a profile.
/// </summary>
[Table("tbl_learners")]
public class Learner : AuditableGuidBase
{
    public Guid UserId { get; set; }
    public User? User { get; set; }

    /// <summary>
    /// As typed at registration. One field, not given/family names: the product is for
    /// international learners, and a form that insists a name splits in two the way an English one
    /// does is wrong for a large share of them.
    /// </summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// Free text — "City, State, Country" is what a form asks for, not a geocoded place.
    /// </summary>
    public string? Location { get; set; }

    public override string? GetEntityName() => FullName;
}
