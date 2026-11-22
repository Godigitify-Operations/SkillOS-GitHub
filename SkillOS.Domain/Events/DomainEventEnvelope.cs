namespace SkillOS.Domain.Events;

/// <summary>
/// Hangfire payload for a domain event. Carries the actor captured at request time, because the
/// job runs outside the HTTP scope.
/// </summary>
public sealed class DomainEventEnvelope
{
    public string EventTypeName { get; init; } = string.Empty;
    public DateTime OccurredAt { get; init; }
    public string PayloadJson { get; init; } = string.Empty;

    public Guid ActorUserId { get; init; }
    public string ActorUserName { get; init; } = string.Empty;
    public string? ActorUserRole { get; init; }
    public string? ActorIpAddress { get; init; }
}
