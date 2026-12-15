using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.User;

namespace SkillOS.Domain.Courses;

[Table("tbl_learner_course_enrollments")]
public class LearnerCourseEnrollment : AuditableGuidBase
{
    public Guid LearnerId { get; set; }
    public Learner? Learner { get; set; }

    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public DateTime EnrolledAt { get; set; }
    public DateTime? CompletedAt { get; set; }
}
