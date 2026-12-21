using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Domain.Courses;

[Table("tbl_courses_detail")]
public class CourseDetail : AuditableGuidBase
{
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? CourseCode { get; set; }
    public string Subtitle { get; set; } = string.Empty;
    public CourseLanguage Language { get; set; } = CourseLanguage.English;
    public CourseCategory? Category { get; set; }
    public CourseDifficulty DifficultyLevel { get; set; }
    public string? BadgeText { get; set; }
    public int DurationWeeks { get; set; }
    public int TotalHours { get; set; }
    public int TotalModules { get; set; }
    public decimal BasePrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public DateTime? DiscountExpiresAt { get; set; }

    // Relative Azure Blob Storage keys
    public string ThumbnailBlob { get; set; } = string.Empty;
    public string PreviewVideoBlob { get; set; } = string.Empty;
    public string? PreviewVideoDuration { get; set; }

    public decimal AverageRating { get; set; }
    public int TotalRatings { get; set; }
    public int TotalLearners { get; set; }
    public bool IsPublished { get; set; }

    public List<string> RelatedTopics { get; set; } = new();

    public Guid InstructorId { get; set; }
    public Instructor? Instructor { get; set; }

    public ICollection<ProgrammeCourse> ProgrammeCourses { get; set; } = new List<ProgrammeCourse>();

    public ICollection<CourseCurriculumModule> Modules { get; set; } = new List<CourseCurriculumModule>();
    public ICollection<CourseProject> Projects { get; set; } = new List<CourseProject>();
    public ICollection<CourseHighlight> Highlights { get; set; } = new List<CourseHighlight>();
    public ICollection<CourseCareerOutcome> CareerOutcomes { get; set; } = new List<CourseCareerOutcome>();
    public ICollection<CourseReview> Reviews { get; set; } = new List<CourseReview>();

    public override string? GetEntityName() => Title;
}

