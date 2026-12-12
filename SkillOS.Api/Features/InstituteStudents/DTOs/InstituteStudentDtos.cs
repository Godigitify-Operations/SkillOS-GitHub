namespace SkillOS.Api.Features.InstituteStudents.DTOs;

public class BatchOptionDto
{
    public Guid? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public int? StartYear { get; set; }
    public int? EndYear { get; set; }
    public int? ProgrammeId { get; set; }
    public int? CurrentSemester { get; set; }
    public List<int> Semesters { get; set; } = new();
    public int StudentCount { get; set; }
}

public class GetInstituteBatchesResponseDto
{
    public Guid UniversityId { get; set; }
    public string UniversityName { get; set; } = string.Empty;
    public string? UniversityLogoUrl { get; set; }
    public List<BatchOptionDto> Batches { get; set; } = new();
}

public class StudentInviteItemDto
{
    public string Email { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string? RollNumber { get; set; }
}

public class InviteStudentsRequestDto
{
    public Guid? CohortId { get; set; }
    public string? BatchName { get; set; }
    public int? ProgrammeId { get; set; }
    public int? Semester { get; set; }
    public List<StudentInviteItemDto> Students { get; set; } = new();
}

public class StudentInvitationDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string? RollNumber { get; set; }
    public string? BatchName { get; set; }
    public int? Semester { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Message { get; set; }
    public string ActivationUrl { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

public class ValidateInvitationResponseDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string UniversityName { get; set; } = string.Empty;
    public string? UniversityLogoUrl { get; set; }
    public string? BatchName { get; set; }
    public string RoleType { get; set; } = "Student";
}

public class InstituteStudentTableRowDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? RollNumber { get; set; }
    public Guid? CohortId { get; set; }
    public string? CohortName { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? ActivatedAt { get; set; }
}
