using MediatR;

namespace SkillOS.Domain.Events;

/// <summary>
/// Domain event interface extending MediatR's INotification with a timestamp.
/// </summary>
public interface IDomainEvent : INotification
{
    DateTime OccurredAt { get; }
}
