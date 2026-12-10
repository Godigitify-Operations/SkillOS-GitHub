namespace SkillOS.Api.Features.InstituteDashboard.DTOs;

public sealed record InstituteEnrollmentPointDto(string Month, int Value);

public sealed record InstituteActivityItemDto(
    string Id,
    string Title,
    string OccurredAtIso,
    string Icon);

public sealed record InstituteContentTotalsDto(
    int CoursesCount,
    int LabsCount,
    int AssignmentsCount,
    int ProblemsCount,
    int ContestsCount);

public sealed record InstituteDashboardDto(
    IReadOnlyList<InstituteEnrollmentPointDto> EnrollmentTrend,
    IReadOnlyList<InstituteActivityItemDto> RecentActivity,
    InstituteContentTotalsDto ContentTotals);
