using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;
using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class UserPermissionConfiguration: IEntityTypeConfiguration<UserPermission>
{    
    public void Configure(EntityTypeBuilder<UserPermission> builder)
    {
        builder.Property(e => e.OverWritePermissions).HasColumnType("jsonb");
        // Add unique constraint to prevent duplicate user-menu combinations
        builder.HasIndex(e => new { e.UserId, e.MenuId })
            .IsUnique();
    }
}
