using SkillOS.Domain.Audit;

namespace SkillOS.Domain.Events;

public sealed record EntityCreatedEvent(
    string EntityTypeName,
    string EntityId,
    string? EntityName) : DomainEventBase
{
    public List<FieldChange>? Changes { get; init; }
}

public sealed record EntityUpdatedEvent(
    string EntityTypeName,
    string EntityId,
    string? EntityName) : DomainEventBase
{
    public List<FieldChange>? Changes { get; init; }
}

/// <summary>Stored in ActivityLog.Action — never renumber.</summary>
public enum EntityStatusAction
{
    Created      = 0,
    Updated      = 1,
    Deleted      = 2,
    // 3 is reserved (formerly StatusChanged). Do not reuse.
    Restored     = 4,
    BulkImported = 5,
    BulkUpdated  = 6,
    BulkDeleted  = 7,
    Enabled      = 8,
    Disabled     = 9,
    Archived     = 10,
    Returned     = 11,
    Issued       = 12,
}

public sealed record EntityStatusChangedEvent(
    string EntityTypeName,
    string EntityId,
    EntityStatusAction Action,
    string? EntityName) : DomainEventBase
{
    /// <summary>Settable so the DbContext can add change-tracker diffs to an event a domain method raised.</summary>
    public List<FieldChange>? Changes { get; set; }
}
