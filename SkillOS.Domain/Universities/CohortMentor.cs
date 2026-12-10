using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Courses;

namespace SkillOS.Domain.Universities;

[Table("tbl_cohort_mentors")]
public class CohortMentor : AuditableGuidBase
{
    public Guid CohortId { get; set; }
    public Cohort? Cohort { get; set; }

    public Guid InstructorId { get; set; }
    public Instructor? Instructor { get; set; }

    public bool IsLead { get; set; }
    public int? Semester { get; set; }
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public override string? GetEntityName() => $"Mentor {InstructorId} in Cohort {CohortId}";
}
