using SkillOS.Domain.Base;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.User;

/// <summary>
/// A learner's profile, one row per learner User. Separate from User, which is shared identity for
/// every account type. Created in the same SaveChanges as the user.
/// </summary>
[Table("tbl_learners")]
public class Learner : AuditableGuidBase
{
    public Guid UserId { get; set; }
    public User? User { get; set; }

    public string? FirstName { get; set; }

    public string? LastName { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string? Location { get; set; }

    public string? State { get; set; }

    public DateTime? TermsAcceptedAt { get; set; }

    /// <summary>Terms of Service version agreed to, e.g. "v1.0".</summary>
    public string? TermsVersion { get; set; }

    public string? EducationStage { get; set; }
    public string? CustomEducationStage { get; set; }

    public Guid? CourseId { get; set; }
    public SkillOS.Domain.Catalog.Course? Course { get; set; }
    public string? CustomCourse { get; set; }

    public Guid? InstitutionId { get; set; }
    public SkillOS.Domain.Catalog.Institution? Institution { get; set; }
    public string? CustomInstitution { get; set; }

    public Guid? UniversityId { get; set; }
    public SkillOS.Domain.Universities.University? University { get; set; }

    public Guid? CohortId { get; set; }
    public SkillOS.Domain.Universities.Cohort? Cohort { get; set; }

    public Guid? TargetRoleId { get; set; }
    public SkillOS.Domain.Catalog.TechRole? TargetRole { get; set; }
    public string? CustomRole { get; set; }

    /// <summary>
    /// Target tech roles selected during onboarding, stored as jsonb.
    /// </summary>
    public List<string> TargetRoles { get; set; } = new();

    public string? LearningLanguage { get; set; }

    /// <summary>jsonb.</summary>
    public List<string> Skills { get; set; } = new();

    public string? AssessmentStatus { get; set; }

    public DateTime? OnboardingCompletedAt { get; set; }

    public override string? GetEntityName() =>
        !string.IsNullOrWhiteSpace(FullName) ? FullName : $"{FirstName} {LastName}".Trim();
}
