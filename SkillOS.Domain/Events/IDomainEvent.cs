using MediatR;

namespace SkillOS.Domain.Events;

public interface IDomainEvent : INotification
{
    DateTime OccurredAt { get; }
}
