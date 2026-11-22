using System.Text.Json;
using System.Collections.Generic;
using MediatR;
using Microsoft.Extensions.Logging;
using SkillOS.Background.Executor.Interface;
using SkillOS.Domain.Common;
using SkillOS.Domain.Events;

namespace SkillOS.Background.Executor;

/// <summary>
/// Publishes queued domain events, restoring the actor's UserContext first so handlers can write
/// activity logs.
/// </summary>
public class DomainEventDispatcherExecutor : IExecutor
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly IPublisher _publisher;
    private readonly ILogger<DomainEventDispatcherExecutor> _logger;
    private readonly UserContext _userContext;

    public DomainEventDispatcherExecutor(
        IPublisher publisher,
        ILogger<DomainEventDispatcherExecutor> logger,
        UserContext userContext)
    {
        _publisher   = publisher   ?? throw new ArgumentNullException(nameof(publisher));
        _logger      = logger      ?? throw new ArgumentNullException(nameof(logger));
        _userContext = userContext  ?? throw new ArgumentNullException(nameof(userContext));
    }

    public async Task Execute(Dictionary<string, object> data)
    {
        if (data == null || !data.TryGetValue("EnvelopesJson", out var value) || value is not string envelopesJson)
        {
            _logger.LogWarning("DomainEventDispatcher job called without EnvelopesJson");
            return;
        }

        var envelopes = JsonSerializer.Deserialize<List<DomainEventEnvelope>>(envelopesJson, JsonOptions);
        if (envelopes == null || envelopes.Count == 0)
            return;

        foreach (var envelope in envelopes)
        {
            try
            {
                _userContext.UserId      = envelope.ActorUserId;
                _userContext.Id          = envelope.ActorUserId;
                _userContext.UserName    = envelope.ActorUserName;
                _userContext.UserRole    = envelope.ActorUserRole;
                _userContext.IpAddress   = envelope.ActorIpAddress;

                var type = Type.GetType(envelope.EventTypeName, throwOnError: false);
                if (type == null)
                {
                    _logger.LogWarning("Domain event type not found: {EventTypeName}", envelope.EventTypeName);
                    continue;
                }

                var evt = JsonSerializer.Deserialize(envelope.PayloadJson, type, JsonOptions);
                if (evt is not IDomainEvent domainEvent)
                {
                    _logger.LogWarning("Deserialized type {Type} is not IDomainEvent", type.Name);
                    continue;
                }

                await _publisher.Publish(domainEvent).ConfigureAwait(false);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to publish domain event {EventTypeName}", envelope.EventTypeName);
                throw;
            }
        }
    }
}
