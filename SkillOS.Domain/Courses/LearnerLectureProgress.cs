using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
namespace SkillOS.Domain.Courses;
public enum LectureProgressStatus : byte { InProgress = 1, Completed = 2 }
[Table("tbl_learner_lecture_progress")]
public class LearnerLectureProgress : AuditableGuidBase
{
    public Guid LearnerId { get; set; }
    public Learner? Learner { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public ProgrammeCourse? ProgrammeCourse { get; set; }
    public Guid LectureId { get; set; }
    public CourseCurriculumLecture? Lecture { get; set; }
    public LectureProgressStatus Status { get; set; } = LectureProgressStatus.InProgress;
    public int LastPositionSeconds { get; set; }
    public int FurthestPositionSeconds { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime LastAccessedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
}
