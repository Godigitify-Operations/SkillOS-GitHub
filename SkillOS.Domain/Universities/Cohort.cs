using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_cohorts")]
public class Cohort : AuditableGuidBase
{
    // Common fields
    public CohortType CohortType { get; set; } = CohortType.University;
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Timezone { get; set; } = "Asia/Kolkata";
    public CohortDeliveryMode DeliveryMode { get; set; } = CohortDeliveryMode.Online;
    public CohortVisibility Visibility { get; set; } = CohortVisibility.Private;
    public int? MaxSeats { get; set; }
    public int? MinSeats { get; set; }

    public Guid? LeadInstructorId { get; set; }
    public Instructor? LeadInstructor { get; set; }

    public CohortStatus Status { get; set; } = CohortStatus.Draft;

    // University-specific fields (nullable for Public cohorts)
    public Guid? UniversityId { get; set; }
    public University? University { get; set; }

    public int? ProgrammeId { get; set; }
    public Programme? Programme { get; set; }

    public int? StartYear { get; set; }
    public int? EndYear { get; set; }
    public string? Department { get; set; }
    public string? Section { get; set; }
    public int? CurrentSemester { get; set; }
    public List<int> Semesters { get; set; } = new();

    // Public cohort fields (nullable for University cohorts; Price 0/null = free)
    public Guid? CourseId { get; set; }
    public Course? Course { get; set; }
    public string? Slug { get; set; }
    public decimal? Price { get; set; }
    public string? Currency { get; set; } = "INR";
    public DateTime? EnrollmentOpensAt { get; set; }
    public DateTime? EnrollmentClosesAt { get; set; }
    public string? RefundPolicy { get; set; }
    public string? LiveSessionLink { get; set; }
    public string? CommunityLink { get; set; }
    public bool IssueCertificate { get; set; }

    public ICollection<StudentInvitation> Invitations { get; set; } = new List<StudentInvitation>();
    public ICollection<MentorInvitation> MentorInvitations { get; set; } = new List<MentorInvitation>();
    public ICollection<CohortMentor> CohortMentors { get; set; } = new List<CohortMentor>();
    public ICollection<SkillOS.Domain.User.Learner> Learners { get; set; } = new List<SkillOS.Domain.User.Learner>();
    public ICollection<CohortMember> Members { get; set; } = new List<CohortMember>();

    public override string? GetEntityName() => $"{Name} ({Code})";
}
