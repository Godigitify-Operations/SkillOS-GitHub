using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace SkillOS.Persistance.ModelBuilderExtensions;

public static class SnakeCaseNamingExtension
{
    public static void UseSnakeCaseNamingConvention(this ModelBuilder modelBuilder)
    {
        // Configure all entities to use snake_case naming
        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            // Set table name to snake_case
            entity.SetTableName(ToSnakeCase(entity.GetTableName()));

            // Set column names to snake_case
            foreach (var property in entity.GetProperties())
            {
                property.SetColumnName(ToSnakeCase(property.GetColumnName()));
            }

            // Set foreign key names to snake_case
            foreach (var key in entity.GetForeignKeys())
            {
                key.SetConstraintName(ToSnakeCase(key.GetConstraintName()));
            }

            // Set index names to snake_case
            foreach (var index in entity.GetIndexes())
            {
                index.SetDatabaseName(ToSnakeCase(index.GetDatabaseName()));
            }
        }
    }

    private static string ToSnakeCase(string? input)
    {
        if (string.IsNullOrEmpty(input))
            return input ?? string.Empty;

        // Convert PascalCase to snake_case
        return Regex.Replace(input, @"([a-z0-9])([A-Z])", "$1_$2").ToLowerInvariant();
    }
}
