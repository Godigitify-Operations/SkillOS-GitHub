using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance;
using SkillOS.Persistance.Seeding;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Extensions;

public static class DatabaseExtensions
{
    public static IServiceCollection AddApplicationDatabase(this IServiceCollection services, AppConfiguration appConfig)
    {
        return services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(appConfig.ConnectionStrings.DefaultConnection, npgsql =>
                npgsql.ConfigureDataSource(dataSource => dataSource.EnableDynamicJson())));
    }

    public static void MigrateDatabase(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        db.Database.Migrate();

        try
        {
            db.Database.ExecuteSqlRaw(@"
                WITH DuplicateOrderModules AS (
                    SELECT m.id,
                           ROW_NUMBER() OVER (
                               PARTITION BY m.course_id 
                               ORDER BY 
                                   (CASE WHEN EXISTS (
                                       SELECT 1 FROM tbl_course_curriculum_modules o 
                                       WHERE o.course_id = m.course_id 
                                         AND o.is_deleted = false 
                                         AND o.created_at < m.created_at 
                                         AND o.order_index >= m.order_index
                                   ) THEN 1 ELSE 0 END) ASC,
                                   m.order_index ASC,
                                   m.created_at ASC
                           ) AS corrected_order
                    FROM tbl_course_curriculum_modules m
                    WHERE m.is_deleted = false
                )
                UPDATE tbl_course_curriculum_modules m
                SET order_index = d.corrected_order
                FROM DuplicateOrderModules d
                WHERE m.id = d.id AND m.order_index != d.corrected_order;
            ");
        }
        catch
        {
            // Best effort database cleanup on startup
        }
    }

    public static async Task SeedReferenceDataAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var logger = scope.ServiceProvider.GetService<ILogger<Program>>();

        await CatalogDatabaseSeeder.SeedCatalogDataAsync(db, logger);

        // Development only: sample university catalogue.
        if (app.Environment.IsDevelopment())
        {
            await UniversityCatalogueSeeder.SeedAsync(db, logger);
        }
    }
}
