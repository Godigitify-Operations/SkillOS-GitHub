using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Universities;

[Table("tbl_cohorts")]
public class Cohort : AuditableGuidBase
{
    public Guid UniversityId { get; set; }
    public University? University { get; set; }

    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }

    public int? ProgrammeId { get; set; }
    public Programme? Programme { get; set; }

    public int? StartYear { get; set; }
    public int? EndYear { get; set; }

    public ICollection<StudentInvitation> Invitations { get; set; } = new List<StudentInvitation>();
    public ICollection<SkillOS.Domain.User.Learner> Learners { get; set; } = new List<SkillOS.Domain.User.Learner>();

    public override string? GetEntityName() => $"{Name} ({Code})";
}
