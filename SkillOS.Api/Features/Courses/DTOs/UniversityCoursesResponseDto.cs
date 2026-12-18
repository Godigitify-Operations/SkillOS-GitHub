using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.Courses.DTOs;

public class UniversityCourseSummaryDto : CourseSummaryDto
{
    public int Semester { get; set; }
    public new string CourseCode { get; set; } = string.Empty;
    public string? CourseClassification { get; set; }
    public decimal? Credits { get; set; }
    public int DisplayOrder { get; set; }
}

public class ProgrammeOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string Slug { get; set; } = string.Empty;
    public int CourseCount { get; set; }
}

public class UniversityCoursesResponseDto
{
    public Guid? UniversityId { get; set; }
    public string UniversityName { get; set; } = string.Empty;
    public string? UniversityLogoUrl { get; set; }
    public int? ProgrammeId { get; set; }
    public string ProgrammeName { get; set; } = string.Empty;
    public List<ProgrammeOptionDto> Programmes { get; set; } = new();
    public List<int> AvailableSemesters { get; set; } = new();
    public PagedResult<UniversityCourseSummaryDto> Items { get; set; } = new();
}

