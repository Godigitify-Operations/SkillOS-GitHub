using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Catalog;

namespace SkillOS.Persistance.Seeding;

public static class CatalogDatabaseSeeder
{
    private sealed class RawInstitution
    {
        public string? name { get; set; }
        public string? shortName { get; set; }
        public string? code { get; set; }
        public string? state { get; set; }
        public string? district { get; set; }
        public string? country { get; set; }
        public List<string>? aliases { get; set; }
    }

    private sealed class RawRoleCategory
    {
        public string? category { get; set; }
        public List<string>? roles { get; set; }
    }

    public static async Task SeedCatalogDataAsync(
        ApplicationDbContext db,
        ILogger? logger = null,
        CancellationToken ct = default)
    {
        var dataDir = FindDataDirectory();
        if (dataDir == null)
        {
            logger?.LogWarning("Seeding Data directory could not be located; skipping catalog seed.");
            return;
        }

        // 1. Seed Courses
        if (!await db.Courses.AnyAsync(ct))
        {
            var coursesFile = Path.Combine(dataDir, "courses.json");
            if (File.Exists(coursesFile))
            {
                logger?.LogInformation("Seeding courses from {File}...", coursesFile);
                var json = await File.ReadAllTextAsync(coursesFile, ct);
                var coursesByStage = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(json);

                if (coursesByStage != null)
                {
                    var order = 0;
                    foreach (var (stage, courseList) in coursesByStage)
                    {
                        foreach (var courseName in courseList)
                        {
                            db.Courses.Add(new Course
                            {
                                Id = Guid.NewGuid(),
                                Name = courseName.Trim(),
                                Stage = stage.Trim(),
                                DisplayOrder = ++order,
                                CreatedAt = DateTime.UtcNow,
                                IsActive = true,
                                IsDeleted = false
                            });
                        }
                    }

                    await db.SaveChangesAsync(ct);
                    logger?.LogInformation("Seeded {Count} courses.", order);
                }
            }
        }

        // 2. Seed Tech Roles
        if (!await db.TechRoles.AnyAsync(ct))
        {
            var rolesFile = Path.Combine(dataDir, "roles.json");
            if (File.Exists(rolesFile))
            {
                logger?.LogInformation("Seeding tech roles from {File}...", rolesFile);
                var json = await File.ReadAllTextAsync(rolesFile, ct);
                var roleCategories = JsonSerializer.Deserialize<List<RawRoleCategory>>(json);

                if (roleCategories != null)
                {
                    var order = 0;
                    foreach (var category in roleCategories)
                    {
                        var catName = category.category?.Trim() ?? "General";
                        if (category.roles == null) continue;

                        foreach (var title in category.roles)
                        {
                            db.TechRoles.Add(new TechRole
                            {
                                Id = Guid.NewGuid(),
                                Title = title.Trim(),
                                Category = catName,
                                DisplayOrder = ++order,
                                CreatedAt = DateTime.UtcNow,
                                IsActive = true,
                                IsDeleted = false
                            });
                        }
                    }

                    await db.SaveChangesAsync(ct);
                    logger?.LogInformation("Seeded {Count} tech roles.", order);
                }
            }
        }

        // 3. Seed Institutions
        if (!await db.Institutions.AnyAsync(ct))
        {
            var institutionsFile = Path.Combine(dataDir, "institutions.json");
            if (File.Exists(institutionsFile))
            {
                logger?.LogInformation("Seeding institutions from {File}...", institutionsFile);
                var json = await File.ReadAllTextAsync(institutionsFile, ct);
                var rawInstitutions = JsonSerializer.Deserialize<List<RawInstitution>>(json);

                if (rawInstitutions != null && rawInstitutions.Count > 0)
                {
                    var batchSize = 1000;
                    var batch = new List<Institution>(batchSize);
                    var total = 0;

                    foreach (var item in rawInstitutions)
                    {
                        if (string.IsNullOrWhiteSpace(item.name)) continue;

                        var name = item.name.Trim();
                        if (name.Length > 480) name = name[..480];

                        var shortName = item.shortName?.Trim();
                        if (shortName != null && shortName.Length > 280) shortName = shortName[..280];

                        var code = item.code?.Trim();
                        if (code != null && code.Length > 80) code = code[..80];

                        var state = item.state?.Trim();
                        if (state != null && state.Length > 180) state = state[..180];

                        var city = item.district?.Trim();
                        if (city != null && city.Length > 180) city = city[..180];

                        var aliasesStr = item.aliases != null && item.aliases.Count > 0
                            ? string.Join(", ", item.aliases.Distinct())
                            : null;
                        if (aliasesStr != null && aliasesStr.Length > 2800) aliasesStr = aliasesStr[..2800];

                        batch.Add(new Institution
                        {
                            Id = Guid.NewGuid(),
                            Name = name,
                            ShortName = shortName,
                            Code = code,
                            State = state,
                            City = city,
                            Country = "India",
                            Aliases = aliasesStr,
                            DisplayOrder = ++total,
                            CreatedAt = DateTime.UtcNow,
                            IsActive = true,
                            IsDeleted = false
                        });

                        if (batch.Count >= batchSize)
                        {
                            db.Institutions.AddRange(batch);
                            await db.SaveChangesAsync(ct);
                            batch.Clear();
                            logger?.LogInformation("Saved batch of institutions, total so far: {Total}", total);
                        }
                    }

                    if (batch.Count > 0)
                    {
                        db.Institutions.AddRange(batch);
                        await db.SaveChangesAsync(ct);
                        batch.Clear();
                    }

                    logger?.LogInformation("Seeded {Count} institutions successfully.", total);
                }
            }
        }
    }

    public static string? GetDataDirectory() => FindDataDirectory();

    private static string? FindDataDirectory()
    {
        var candidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "Seeding", "Data"),
            Path.Combine(Directory.GetCurrentDirectory(), "SkillOS.Persistance", "Seeding", "Data"),
            Path.Combine(Directory.GetCurrentDirectory(), "..", "SkillOS.Persistance", "Seeding", "Data")
        };

        foreach (var path in candidates)
        {
            if (Directory.Exists(path) && File.Exists(Path.Combine(path, "courses.json")))
            {
                return Path.GetFullPath(path);
            }
        }

        return null;
    }
}
