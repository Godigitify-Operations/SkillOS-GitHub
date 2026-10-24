namespace SkillOS.Domain.Events;

/// <summary>
/// Serializable DTO for enqueueing domain events to Hangfire.
/// Actor context is captured at HTTP request time so handlers can persist activity logs
/// even though they run in a background job where the HTTP scope is gone.
/// </summary>
public sealed class DomainEventEnvelope
{
    public string EventTypeName { get; init; } = string.Empty;
    public DateTime OccurredAt { get; init; }
    public string PayloadJson { get; init; } = string.Empty;

    // Actor context — captured from UserContext at enqueue time (HTTP scope)
    public Guid ActorUserId { get; init; }
    public string ActorUserName { get; init; } = string.Empty;
    public string? ActorUserRole { get; init; }
    public string? ActorIpAddress { get; init; }
}
