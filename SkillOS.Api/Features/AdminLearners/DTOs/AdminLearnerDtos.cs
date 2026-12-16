using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.AdminLearners.DTOs;

public class AdminLearnersPagedResult : PagedResult<AdminLearnerTableRowDto>
{
    public int TotalEnrolled { get; set; }
    public int TotalPending { get; set; }
}

public class AdminLearnerTableRowDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? RollNumber { get; set; }
    public Guid? UniversityId { get; set; }
    public string? UniversityName { get; set; }
    public Guid? CohortId { get; set; }
    public string? CohortName { get; set; }
    public string? ProfileImageUrl { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? ActivatedAt { get; set; }
}

public class AdminUniversityOptionDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
}

public class GetAdminLearnerBatchesResponseDto
{
    public Guid? UniversityId { get; set; }
    public string? UniversityName { get; set; }
    public string? UniversityLogoUrl { get; set; }
    public List<AdminUniversityOptionDto> Universities { get; set; } = new();
    public List<BatchOptionDto> Batches { get; set; } = new();
}
