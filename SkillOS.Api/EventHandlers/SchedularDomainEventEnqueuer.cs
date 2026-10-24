using System.Text.Json;
using SkillOS.Background.Interface;
using SkillOS.Domain;
using SkillOS.Domain.Common;
using SkillOS.Domain.Events;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Enqueues domain events via ISchedular.RunNow so the DomainEventDispatcherExecutor runs in background.
/// Registered as IDomainEventEnqueuer; ApplicationDbContext calls Enqueue after save.
/// Actor context (user id, name, role, IP) is captured from the HTTP scope here so it
/// survives serialization into the Hangfire job payload.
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

    public void Enqueue(IReadOnlyList<IDomainEvent> events)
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

        _ = _schedular.RunNow(JobConstants.DomainEventDispatcherJob, data);
    }
}
