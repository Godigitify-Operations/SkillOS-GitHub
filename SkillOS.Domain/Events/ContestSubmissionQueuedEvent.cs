namespace SkillOS.Domain.Events;

public sealed record ContestSubmissionQueuedEvent(Guid SubmissionId) : DomainEventBase;
