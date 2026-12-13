namespace SkillOS.Api.Features.AdminInstitutes.DTOs;

public sealed record AdminInstituteRowDto(
    Guid Id,
    string Name,
    string City,
    // UniversityStatus member name.
    string Status,
    int StudentsCount,
    int ProgrammesCount,
    DateTime CreatedAt);

public sealed record AdminInstitutesSummaryDto(
    int Total,
    int AddedThisMonth,
    IReadOnlyList<AdminInstituteRowDto> Recent);
