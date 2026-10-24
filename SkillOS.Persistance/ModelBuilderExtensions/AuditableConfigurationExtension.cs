using System;
using SkillOS.Domain.Base;
using Microsoft.EntityFrameworkCore;

namespace SkillOS.Persistance.ModelBuilderExtensions;

public static class ModelBuilderExtensions
{
    public static void ApplyAuditableConfiguration<T>(this ModelBuilder modelBuilder)
        where T : AuditableBase
    {
        var entity = modelBuilder.Entity<T>();

        entity.HasOne(a => a.CreatedByUser)
            .WithMany()
            .HasForeignKey(a => a.CreatedBy)
            .OnDelete(DeleteBehavior.SetNull);

        entity.HasOne(a => a.UpdatedByUser)
            .WithMany()
            .HasForeignKey(a => a.UpdatedBy)
            .OnDelete(DeleteBehavior.SetNull);
    }

        // New generic method that works with any auditable base type
    public static void ApplyAllAuditableConfigurations(this ModelBuilder modelBuilder)
    {
        var auditableEntityTypes = modelBuilder.Model.GetEntityTypes()
            .Where(e => typeof(AuditableBase).IsAssignableFrom(e.ClrType))
            .Select(e => e.ClrType)
            .ToList();
        
        foreach (var entityType in auditableEntityTypes)
        {
            var method = typeof(ModelBuilderExtensions).GetMethod(nameof(ApplyAuditableConfiguration));
            if (method != null)
            {
                var genericMethod = method.MakeGenericMethod(entityType);
                genericMethod.Invoke(null, new object[] { modelBuilder });
            }
        }
    }
}
