using MediatR;
using SkillOS.Background.Interface;
using SkillOS.Domain;
using SkillOS.Domain.Events;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Enqueues an isolated Hangfire job to judge a queued contest submission so retries
/// cover only judging rather than replaying the entire domain-event dispatcher envelope.
/// </summary>
public sealed class ContestSubmissionQueuedEventHandler : INotificationHandler<ContestSubmissionQueuedEvent>
{
    private readonly ISchedular _schedular;

    public ContestSubmissionQueuedEventHandler(ISchedular schedular)
    {
        _schedular = schedular ?? throw new ArgumentNullException(nameof(schedular));
    }

    public Task Handle(ContestSubmissionQueuedEvent notification, CancellationToken cancellationToken)
    {
        var data = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase)
        {
            ["SubmissionId"] = notification.SubmissionId.ToString()
        };

        _ = _schedular.RunNow(JobConstants.JudgeContestSubmissionJob, data);
        return Task.CompletedTask;
    }
}
