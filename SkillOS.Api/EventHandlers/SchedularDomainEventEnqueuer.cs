using System.Text.Json;
using SkillOS.Background.Interface;
using SkillOS.Domain;
using SkillOS.Domain.Common;
using SkillOS.Domain.Events;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Queues domain events as a Hangfire job, capturing the actor from the HTTP scope so it survives
/// serialization.
/// </summary>
public sealed class SchedularDomainEventEnqueuer : IDomainEventEnqueuer
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly ISchedular _schedular;
    private readonly UserContext _userContext;

    public SchedularDomainEventEnqueuer(ISchedular schedular, UserContext userContext)
    {
        _schedular   = schedular ?? throw new ArgumentNullException(nameof(schedular));
        _userContext = userContext;
    }

    public async Task EnqueueAsync(IReadOnlyList<IDomainEvent> events, CancellationToken cancellationToken = default)
    {
        if (events == null || events.Count == 0) return;

        var actorUserId      = _userContext.UserId;
        var actorUserName    = _userContext.UserName;
        var actorUserRole    = _userContext.UserRole;
        var actorIpAddress   = _userContext.IpAddress;

        var envelopes = events.Select(evt =>
        {
            var type = evt.GetType();
            var payloadJson = JsonSerializer.Serialize(evt, type, JsonOptions);
            return new DomainEventEnvelope
            {
                EventTypeName    = type.AssemblyQualifiedName ?? type.FullName ?? type.Name,
                OccurredAt       = evt.OccurredAt,
                PayloadJson      = payloadJson,
                ActorUserId      = actorUserId,
                ActorUserName    = actorUserName,
                ActorUserRole    = actorUserRole,
                ActorIpAddress   = actorIpAddress
            };
        }).ToList();

        var envelopesJson = JsonSerializer.Serialize(envelopes, JsonOptions);
        var data = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase)
        {
            ["EnvelopesJson"] = envelopesJson
        };

        await _schedular.RunNow(JobConstants.DomainEventDispatcherJob, data).ConfigureAwait(false);
    }
}
