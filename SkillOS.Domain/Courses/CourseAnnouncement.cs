using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
namespace SkillOS.Domain.Courses;
[Table("tbl_course_announcements")]
public class CourseAnnouncement : AuditableGuidBase
{
    public Guid ProgrammeCourseId { get; set; }
    public ProgrammeCourse? ProgrammeCourse { get; set; }
    public Guid AuthorUserId { get; set; }
    public SkillOS.Domain.User.User? AuthorUser { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public bool IsPinned { get; set; }
    public bool IsPublished { get; set; }
    public DateTime? PublishedAt { get; set; }
}
