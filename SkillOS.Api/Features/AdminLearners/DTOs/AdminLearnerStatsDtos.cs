namespace SkillOS.Api.Features.AdminLearners.DTOs;

/// <summary>
/// New student accounts in one calendar month of the requested time zone (see ReportingTimeZone) —
/// not cumulative. Year, Month and Label name that local month.
/// </summary>
public sealed record AdminLearnerRegistrationPointDto(int Year, int Month, string Label, int Count);

public sealed record AdminLearnerStatsDto(
    int Total,
    int AddedThisMonth,
    IReadOnlyList<AdminLearnerRegistrationPointDto> Registrations);
