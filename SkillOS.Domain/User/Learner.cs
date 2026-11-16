using SkillOS.Domain.Base;
using System.Collections.Generic;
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

    public string? FirstName { get; set; }

    public string? LastName { get; set; }

    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// Free text — "City, State, Country" is what a form asks for, not a geocoded place.
    /// </summary>
    public string? Location { get; set; }

    /// <summary>
    /// UTC timestamp when the learner agreed to the Terms of Service during registration.
    /// </summary>
    public DateTime? TermsAcceptedAt { get; set; }

    /// <summary>
    /// Version identifier of the Terms of Service agreed to (e.g. "v1.0").
    /// </summary>
    public string? TermsVersion { get; set; }

    /// <summary>
    /// Education stage selected during onboarding (School, Diploma, Undergraduate, etc.)
    /// </summary>
    public string? EducationStage { get; set; }
    public string? CustomEducationStage { get; set; }

    public Guid? CourseId { get; set; }
    public SkillOS.Domain.Catalog.Course? Course { get; set; }
    public string? CustomCourse { get; set; }

    public Guid? InstitutionId { get; set; }
    public SkillOS.Domain.Catalog.Institution? Institution { get; set; }
    public string? CustomInstitution { get; set; }

    public Guid? TargetRoleId { get; set; }
    public SkillOS.Domain.Catalog.TechRole? TargetRole { get; set; }
    public string? CustomRole { get; set; }

    public string? LearningLanguage { get; set; }

    /// <summary>
    /// Skills selected or entered during onboarding, stored as jsonb.
    /// </summary>
    public List<string> Skills { get; set; } = new();

    public string? AssessmentStatus { get; set; }

    public DateTime? OnboardingCompletedAt { get; set; }

    public override string? GetEntityName() =>
        !string.IsNullOrWhiteSpace(FullName) ? FullName : $"{FirstName} {LastName}".Trim();
}
