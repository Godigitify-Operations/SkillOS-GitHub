using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.DTOs;

public class ProgrammeTableRowDto
{
    public int Id { get; set; }
    public Guid UniversityId { get; set; }
    public string UniversityName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string Slug { get; set; } = string.Empty;
    public EducationLevel EducationLevel { get; set; }
    public int? FieldOfStudyId { get; set; }
    public string? FieldOfStudyName { get; set; }
    public decimal? DurationYears { get; set; }
    public ProgrammeMode ProgramMode { get; set; }
    public decimal? TuitionFee { get; set; }
    public string? EligibilityCriteria { get; set; }
    public string? DegreeAwarded { get; set; }
    public ProgrammeStatus Status { get; set; }
    public int CoursesCount { get; set; }
    public int IntakesCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class ProgrammeFieldOfStudyOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public class ProgrammeUniversityOptionDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public class ProgrammeLookupsDto
{
    public List<ProgrammeFieldOfStudyOptionDto> FieldsOfStudy { get; set; } = new();
    public List<ProgrammeUniversityOptionDto> Universities { get; set; } = new();
    public bool IsSuperAdmin { get; set; }
}
