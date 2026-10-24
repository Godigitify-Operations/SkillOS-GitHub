using MediatR;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Events;
using SkillOS.Domain.Audit;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Handles entity lifecycle events by persisting an ActivityLog record.
/// Each handler wraps in try-catch so a logging failure never breaks the calling flow.
/// UserContext is pre-populated by DomainEventDispatcherExecutor from the envelope actor context.
/// </summary>
public sealed class EntityCreatedEventHandler : INotificationHandler<EntityCreatedEvent>
{
    private readonly ILogger<EntityCreatedEventHandler> _logger;
    private readonly IActivityLogRepository _activityLogRepository;
    private readonly UserContext _userContext;

    public EntityCreatedEventHandler(
        ILogger<EntityCreatedEventHandler> logger,
        IActivityLogRepository activityLogRepository,
        UserContext userContext)
    {
        _logger = logger;
        _activityLogRepository = activityLogRepository;
        _userContext = userContext;
    }

    public async Task Handle(EntityCreatedEvent notification, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation(
                "Entity created: {EntityType} with Id {EntityId} at {OccurredAt}",
                notification.EntityTypeName,
                notification.EntityId,
                notification.OccurredAt);

            if (_userContext.UserId == Guid.Empty)
            {
                _logger.LogWarning(
                    "Skipped activity log for created {EntityType} Id {EntityId}: UserContext.UserId is empty",
                    notification.EntityTypeName,
                    notification.EntityId);
                return;
            }

            var entityType = notification.EntityTypeName ?? "Unknown";
            var log = new ActivityLog
            {
                IpAddress  = _userContext.IpAddress,
                Module     = EntityModuleMap.Resolve(entityType),
                EntityType = entityType,
                EntityId   = Guid.TryParse(notification.EntityId, out var id) ? id : Guid.Empty,
                EntityName = notification.EntityName,
                Action     = EntityStatusAction.Created,
                Changes    = ActivityLogChanges.WithoutIds(notification.Changes),
            };

            await _activityLogRepository.AddAsync(log, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "EntityCreatedEventHandler failed for {EntityType}", notification.EntityTypeName);
        }
    }
}

public sealed class EntityUpdatedEventHandler : INotificationHandler<EntityUpdatedEvent>
{
    private readonly ILogger<EntityUpdatedEventHandler> _logger;
    private readonly IActivityLogRepository _activityLogRepository;
    private readonly UserContext _userContext;

    public EntityUpdatedEventHandler(
        ILogger<EntityUpdatedEventHandler> logger,
        IActivityLogRepository activityLogRepository,
        UserContext userContext)
    {
        _logger = logger;
        _activityLogRepository = activityLogRepository;
        _userContext = userContext;
    }

    public async Task Handle(EntityUpdatedEvent notification, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation(
                "Entity updated: {EntityType} with Id {EntityId} at {OccurredAt}",
                notification.EntityTypeName,
                notification.EntityId,
                notification.OccurredAt);

            if (_userContext.UserId == Guid.Empty)
            {
                _logger.LogWarning(
                    "Skipped activity log for updated {EntityType} Id {EntityId}: UserContext.UserId is empty",
                    notification.EntityTypeName,
                    notification.EntityId);
                return;
            }

            var entityType = notification.EntityTypeName ?? "Unknown";
            var log = new ActivityLog
            {
                IpAddress  = _userContext.IpAddress,
                Module     = EntityModuleMap.Resolve(entityType),
                EntityType = entityType,
                EntityId   = Guid.TryParse(notification.EntityId, out var id) ? id : Guid.Empty,
                EntityName = notification.EntityName,
                Action     = EntityStatusAction.Updated,
                Changes    = ActivityLogChanges.WithoutIds(notification.Changes),
            };

            await _activityLogRepository.AddAsync(log, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "EntityUpdatedEventHandler failed for {EntityType}", notification.EntityTypeName);
        }
    }
}

public sealed class EntityStatusChangedEventHandler : INotificationHandler<EntityStatusChangedEvent>
{
    private readonly ILogger<EntityStatusChangedEventHandler> _logger;
    private readonly IActivityLogRepository _activityLogRepository;
    private readonly UserContext _userContext;

    public EntityStatusChangedEventHandler(
        ILogger<EntityStatusChangedEventHandler> logger,
        IActivityLogRepository activityLogRepository,
        UserContext userContext)
    {
        _logger = logger;
        _activityLogRepository = activityLogRepository;
        _userContext = userContext;
    }

    public async Task Handle(EntityStatusChangedEvent notification, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation(
                "Entity status changed: {EntityType} Id {EntityId} Action {Action} at {OccurredAt}",
                notification.EntityTypeName,
                notification.EntityId,
                notification.Action,
                notification.OccurredAt);

            if (_userContext.UserId == Guid.Empty)
            {
                _logger.LogWarning(
                    "Skipped activity log for status-changed {EntityType} Id {EntityId} Action {Action}: UserContext.UserId is empty",
                    notification.EntityTypeName,
                    notification.EntityId,
                    notification.Action);
                return;
            }

            var entityType = notification.EntityTypeName ?? "Unknown";
            var log = new ActivityLog
            {
                IpAddress  = _userContext.IpAddress,
                Module     = EntityModuleMap.Resolve(entityType),
                EntityType = entityType,
                EntityId   = Guid.TryParse(notification.EntityId, out var id) ? id : Guid.Empty,
                EntityName = notification.EntityName,
                Action     = notification.Action,
                Changes    = ActivityLogChanges.WithoutIds(notification.Changes),
            };

            await _activityLogRepository.AddAsync(log, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "EntityStatusChangedEventHandler failed for {EntityType}", notification.EntityTypeName);
        }
    }

}

/// <summary>
/// Shared activity-log change helpers. Strips identifier field changes (the entity's own Id and
/// any FK *Id columns) from a Changes payload — raw Guids are noise on the activity timeline.
/// </summary>
internal static class ActivityLogChanges
{
    public static List<FieldChange>? WithoutIds(List<FieldChange>? changes)
    {
        if (changes is null)
            return null;

        // Ordinal (case-sensitive) so PascalCase identifiers like "Id" / "LearnerId" are dropped,
        // while ordinary words ending in "id" (e.g. "Paid", "Valid") are kept.
        var filtered = changes
            .Where(c => !c.Field.EndsWith("Id", StringComparison.Ordinal))
            .ToList();

        return filtered.Count > 0 ? filtered : null;
    }
}

/// <summary>
/// Maps entity type names to their ModuleType.
/// Unrecognised entity types fall back to ModuleType.Administration.
/// </summary>
internal static class EntityModuleMap
{
    private static readonly Dictionary<string, ModuleType> Map = new(StringComparer.OrdinalIgnoreCase)
    {
        // Administration
        { "User",            ModuleType.Administration },
        { "Role",            ModuleType.Administration },
        { "UserRole",        ModuleType.Administration },
        { "Menu",            ModuleType.Administration },
        { "Module",          ModuleType.Administration },
        { "RolePermission",  ModuleType.Administration },
        { "UserPermission",  ModuleType.Administration },

    };

    public static ModuleType Resolve(string entityTypeName) =>
        Map.TryGetValue(entityTypeName, out var module) ? module : ModuleType.Administration;
}
