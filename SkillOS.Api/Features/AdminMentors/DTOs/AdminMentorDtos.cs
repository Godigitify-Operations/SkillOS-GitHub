namespace SkillOS.Api.Features.AdminMentors.DTOs;

public sealed record AdminMentorCourseDto(
    Guid Id,
    string Title,
    string Slug,
    string? CourseCode);

public sealed record AdminMentorRowDto
{
    public Guid Id { get; init; }
    public string RowKind { get; init; } = "mentor"; // "mentor" | "invite"
    public Guid? InstructorId { get; init; }
    public Guid? UserId { get; init; }
    public string FullName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Title { get; init; } = "SkillOS Mentor";
    public string Status { get; init; } = "Active"; // Active | Pending | Expired | Revoked
    public List<AdminMentorCourseDto> AssignedCourses { get; init; } = [];
    public DateTime CreatedAt { get; init; }
    public DateTime? AcceptedAt { get; init; }
    public DateTime? ExpiresAt { get; init; }
}

public sealed record AdminMentorsSummaryDto(
    int TotalMentors,
    int ActiveMentors,
    int PendingInvites,
    int AssignedCourses);

public sealed record AdminMentorsResponseDto
{
    public AdminMentorsSummaryDto Summary { get; init; } = new(0, 0, 0, 0);
    public List<AdminMentorRowDto> Items { get; init; } = [];
    public int TotalCount { get; init; }
    public List<AdminMentorCourseDto> AvailableCourses { get; init; } = [];
}

public sealed record InviteSkillOsMentorResultDto(
    Guid Id,
    string Email,
    string? FullName,
    string Status,
    string ActivationUrl,
    DateTime? ExpiresAt);
