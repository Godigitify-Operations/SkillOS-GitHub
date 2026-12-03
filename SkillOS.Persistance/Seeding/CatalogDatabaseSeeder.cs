using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;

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

    private sealed class RawSkillCategory
    {
        public string? category { get; set; }
        public List<RawSkillItem>? skills { get; set; }
    }

    private sealed class RawSkillItem
    {
        public string? name { get; set; }
        public string? iconKey { get; set; }
        public string? aliases { get; set; }
        public string? relatedRoles { get; set; }
        public int popularityScore { get; set; } = 50;
    }

    private sealed class RawBadgeDefinition
    {
        public string? key { get; set; }
        public string? title { get; set; }
        public string? description { get; set; }
        public string? issuer { get; set; }
        public string? type { get; set; }
        public string? category { get; set; }
        public string? badgeKey { get; set; }
        public string? colorTheme { get; set; }
        public string? triggerType { get; set; }
        public bool isRepeatable { get; set; }
        public int displayOrder { get; set; }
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

        await SeedSkillsCatalogAsync(db, logger, ct);
        await SeedBadgeDefinitionsAsync(db, logger, ct);
    }

    /// <summary>
    /// Idempotently seeds/upserts system badge and certificate definitions from badge_definitions.json.
    /// Does not create learner badge rows — learners earn badges dynamically.
    /// </summary>
    public static async Task SeedBadgeDefinitionsAsync(ApplicationDbContext db, ILogger? logger = null, CancellationToken ct = default)
    {
        var dataDir = FindDataDirectory();
        if (dataDir == null) return;

        var badgeFile = Path.Combine(dataDir, "badge_definitions.json");
        if (!File.Exists(badgeFile)) return;

        var json = await File.ReadAllTextAsync(badgeFile, ct);
        var items = JsonSerializer.Deserialize<List<RawBadgeDefinition>>(json);
        if (items == null) return;

        var existingItems = await db.BadgeDefinitions
            .ToListAsync(ct);
        var existingByKey = existingItems
            .GroupBy(b => b.Key, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

        var addedCount = 0;
        var updatedCount = 0;
        foreach (var raw in items)
        {
            if (string.IsNullOrWhiteSpace(raw.key) || string.IsNullOrWhiteSpace(raw.title)) continue;
            var key = raw.key.Trim().ToLowerInvariant();

            var type = Enum.TryParse<BadgeType>(raw.type, true, out var parsedType) ? parsedType : BadgeType.Badge;
            var trigger = Enum.TryParse<BadgeTriggerType>(raw.triggerType, true, out var parsedTrigger)
                ? parsedTrigger
                : BadgeTriggerType.Automatic;

            var category = string.IsNullOrWhiteSpace(raw.category) ? "General" : raw.category;
            var badgeKey = string.IsNullOrWhiteSpace(raw.badgeKey) ? "trophy" : raw.badgeKey;
            var colorTheme = string.IsNullOrWhiteSpace(raw.colorTheme) ? "amber" : raw.colorTheme;

            if (existingByKey.TryGetValue(key, out var existing))
            {
                if (existing.UpdateMetadata(
                    title: raw.title,
                    type: type,
                    category: category,
                    badgeKey: badgeKey,
                    colorTheme: colorTheme,
                    description: raw.description,
                    issuer: raw.issuer,
                    triggerType: trigger,
                    isRepeatable: raw.isRepeatable,
                    displayOrder: raw.displayOrder))
                {
                    updatedCount++;
                }
                continue;
            }

            var created = BadgeDefinition.Create(
                key: key,
                title: raw.title,
                type: type,
                category: category,
                badgeKey: badgeKey,
                colorTheme: colorTheme,
                description: raw.description,
                issuer: raw.issuer,
                triggerType: trigger,
                isRepeatable: raw.isRepeatable,
                displayOrder: raw.displayOrder);

            db.BadgeDefinitions.Add(created);
            existingByKey[key] = created;
            addedCount++;
        }

        if (addedCount > 0 || updatedCount > 0)
        {
            await db.SaveChangesAsync(ct);
            logger?.LogInformation("Seeded {Added} and updated {Updated} badge definitions.", addedCount, updatedCount);
        }
    }

    /// <summary>
    /// Idempotently seeds/upserts curated skills from skills.json (~400 lightweight rows).
    /// Safe to run on startup so Skill Passport autocomplete is always populated.
    /// </summary>
    public static async Task SeedSkillsCatalogAsync(ApplicationDbContext db, ILogger? logger = null, CancellationToken ct = default)
    {
        var dataDir = FindDataDirectory();
        if (dataDir == null)
        {
            logger?.LogWarning("Skill catalog seeding skipped: Seeding/Data directory not found.");
            return;
        }

        var skillsFile = Path.Combine(dataDir, "skills.json");
        if (!File.Exists(skillsFile)) return;

        var json = await File.ReadAllTextAsync(skillsFile, ct);
        var skillCategories = JsonSerializer.Deserialize<List<RawSkillCategory>>(json);
        if (skillCategories == null) return;

        var existingItems = await db.SkillCatalogItems
            .ToListAsync(ct);
        var existingByName = existingItems
            .GroupBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

        var now = DateTime.UtcNow;
        var order = existingItems.Count;
        var addedCount = 0;
        var updatedCount = 0;

        foreach (var group in skillCategories)
        {
            var resolvedCategory = SkillCategoryExtensions.TryParseCategory(group.category, out var parsedCat)
                ? parsedCat
                : SkillCategory.ProgrammingLanguages;
            if (group.skills == null) continue;

            foreach (var item in group.skills)
            {
                if (string.IsNullOrWhiteSpace(item.name)) continue;
                var trimmedName = item.name.Trim();

                if (existingByName.TryGetValue(trimmedName, out var existing))
                {
                    // Upgrade only Pending user-submitted entries into the approved curated catalog;
                    // leave Rejected moderation decisions untouched.
                    if (existing.Status == SkillCatalogStatus.Pending && existing.Source == SkillCatalogSource.UserSubmitted)
                    {
                        existing.Status = SkillCatalogStatus.Approved;
                        existing.Source = SkillCatalogSource.Seed;
                        existing.Category = resolvedCategory;
                        existing.IconKey = item.iconKey?.Trim() ?? existing.IconKey;
                        existing.Aliases = item.aliases?.Trim() ?? existing.Aliases;
                        existing.RelatedRoles = item.relatedRoles?.Trim() ?? existing.RelatedRoles;
                        existing.PopularityScore = Math.Max(existing.PopularityScore, item.popularityScore);
                        existing.ApprovedAt ??= now;
                        existing.UpdatedAt = now;
                        updatedCount++;
                    }
                    continue;
                }

                var created = new SkillCatalogItem
                {
                    Id = Guid.CreateVersion7(),
                    Name = trimmedName,
                    Category = resolvedCategory,
                    IconKey = item.iconKey?.Trim(),
                    Aliases = item.aliases?.Trim(),
                    RelatedRoles = item.relatedRoles?.Trim(),
                    PopularityScore = item.popularityScore,
                    Status = SkillCatalogStatus.Approved,
                    Source = SkillCatalogSource.Seed,
                    ApprovedAt = now,
                    DisplayOrder = ++order,
                    CreatedAt = now,
                    IsActive = true,
                    IsDeleted = false
                };

                db.SkillCatalogItems.Add(created);
                existingByName[trimmedName] = created;
                addedCount++;
            }
        }

        if (addedCount > 0 || updatedCount > 0)
        {
            await db.SaveChangesAsync(ct);
            logger?.LogInformation("Seeded {Added} and updated {Updated} skill catalog items.", addedCount, updatedCount);
        }
    }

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
