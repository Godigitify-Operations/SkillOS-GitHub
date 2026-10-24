using SkillOS.Domain.Audit;

namespace SkillOS.Domain.Events;

/// <summary>
/// Raised when an entity is created (Added to ChangeTracker).
/// </summary>
public sealed record EntityCreatedEvent(
    string EntityTypeName,
    string EntityId,
    string? EntityName) : DomainEventBase
{
    /// <summary>Initial field values captured from the change tracker. Optional.</summary>
    public List<FieldChange>? Changes { get; init; }
}

/// <summary>
/// Raised when an entity is updated (Modified in ChangeTracker).
/// </summary>
public sealed record EntityUpdatedEvent(
    string EntityTypeName,
    string EntityId,
    string? EntityName) : DomainEventBase
{
    /// <summary>Field-level diffs captured from the change tracker. Optional.</summary>
    public List<FieldChange>? Changes { get; init; }
}

/// <summary>
/// Unified action enum used in domain events and stored in ActivityLog.Action.
/// </summary>
/// Integer values 0-7 match the former LogAction values for DB compatibility.
/// </summary>
public enum EntityStatusAction
{
    Created      = 0,
    Updated      = 1,
    Deleted      = 2,
    // 3 reserved (formerly StatusChanged) — never emitted; status changes use the
    // granular Enabled/Disabled/Archived/Deleted/Restored values instead. Do not reuse.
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

/// <summary>
/// Raised when an entity's status is changed via Enable/Disable/Archive/Delete/Restore.
/// </summary>
public sealed record EntityStatusChangedEvent(
    string EntityTypeName,
    string EntityId,
    EntityStatusAction Action,
    string? EntityName) : DomainEventBase
{
    /// <summary>
    /// Field-level diffs captured from the change tracker. Optional.
    /// Settable so the DbContext can enrich an event a domain method raised
    /// (e.g. Enable/Disable/Archive) — the domain layer has no change-tracker access.
    /// </summary>
    public List<FieldChange>? Changes { get; set; }
}
