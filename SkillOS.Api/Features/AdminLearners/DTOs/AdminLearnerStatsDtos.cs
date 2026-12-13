namespace SkillOS.Api.Features.AdminLearners.DTOs;

/// <summary>New student accounts in one calendar month (UTC) — not cumulative.</summary>
public sealed record AdminLearnerRegistrationPointDto(int Year, int Month, string Label, int Count);

public sealed record AdminLearnerStatsDto(
    int Total,
    int AddedThisMonth,
    IReadOnlyList<AdminLearnerRegistrationPointDto> Registrations);
