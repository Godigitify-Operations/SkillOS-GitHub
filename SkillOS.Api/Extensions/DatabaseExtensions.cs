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
    }

    public static async Task SeedSkillCatalogAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var logger = scope.ServiceProvider.GetService<ILogger<Program>>();

        await CatalogDatabaseSeeder.SeedSkillsCatalogAsync(db, logger);
        await CatalogDatabaseSeeder.SeedBadgeDefinitionsAsync(db, logger);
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
