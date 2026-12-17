using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace SkillOS.Persistance.Interceptors;

/// <summary>
/// Flushes buffered domain events only after the surrounding database transaction commits,
/// and discards them if the transaction rolls back or fails.
/// </summary>
public sealed class DomainEventTransactionInterceptor : DbTransactionInterceptor
{
    public static readonly DomainEventTransactionInterceptor Instance = new();

    private DomainEventTransactionInterceptor() { }

    public override void TransactionCommitted(DbTransaction transaction, TransactionEndEventData eventData)
    {
        if (eventData.Context is ApplicationDbContext db)
            db.FlushPendingDomainEventsAsync(CancellationToken.None).GetAwaiter().GetResult();
    }

    public override async Task TransactionCommittedAsync(
        DbTransaction transaction,
        TransactionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is ApplicationDbContext db)
            await db.FlushPendingDomainEventsAsync(cancellationToken).ConfigureAwait(false);
    }

    public override void TransactionRolledBack(DbTransaction transaction, TransactionEndEventData eventData)
    {
        if (eventData.Context is ApplicationDbContext db)
            db.ClearPendingDomainEvents();
    }

    public override Task TransactionRolledBackAsync(
        DbTransaction transaction,
        TransactionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is ApplicationDbContext db)
            db.ClearPendingDomainEvents();
        return Task.CompletedTask;
    }

    public override void TransactionFailed(DbTransaction transaction, TransactionErrorEventData eventData)
    {
        if (eventData.Context is ApplicationDbContext db)
            db.ClearPendingDomainEvents();
    }

    public override Task TransactionFailedAsync(
        DbTransaction transaction,
        TransactionErrorEventData eventData,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is ApplicationDbContext db)
            db.ClearPendingDomainEvents();
        return Task.CompletedTask;
    }
}
