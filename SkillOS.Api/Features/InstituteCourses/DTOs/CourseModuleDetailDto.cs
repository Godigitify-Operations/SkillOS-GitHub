namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CreateLectureItemDto
{
    public string Title { get; set; } = string.Empty;
    public string? LectureNumber { get; set; }
    public string? LessonNumber { set { if (!string.IsNullOrEmpty(value) && string.IsNullOrEmpty(LectureNumber)) LectureNumber = value; } }
    public string DurationFormatted { get; set; } = "15 mins";
    public int? DurationMinutes { set { if (value.HasValue) DurationFormatted = $"{value.Value} mins"; } }
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }
}

public class CourseModuleDetailDto
{
    public Guid ModuleId { get; set; }
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? LectureCountSummary { get; set; }
    public int OrderIndex { get; set; }
    public List<CreatedLectureDto> Lectures { get; set; } = [];
}

public class CreatedLectureDto
{
    public Guid LectureId { get; set; }
    public string LectureNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string DurationFormatted { get; set; } = string.Empty;
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }
}
