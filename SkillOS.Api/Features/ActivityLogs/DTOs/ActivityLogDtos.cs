namespace SkillOS.Api.Features.ActivityLogs.DTOs;

public sealed record ActivityLogItemDto(
    Guid Id,
    // The acting user's name, or "System" when the change had no user behind it.
    string ActorName,
    // EntityStatusAction member name: Created, Updated, Deleted, …
    string Action,
    // The entity's CLR type name: University, Learner, CourseDetail, …
    string EntityType,
    string? EntityName,
    DateTime OccurredAt);
