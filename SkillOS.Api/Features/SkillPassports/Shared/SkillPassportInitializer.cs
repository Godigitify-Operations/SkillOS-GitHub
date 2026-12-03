using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Enum;
using SkillOS.Domain.SkillPassport;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.SkillPassports.Shared;

public static partial class SkillPassportInitializer
{
    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonSlugRegex();

    private static readonly HashSet<string> ReservedHandles = new(StringComparer.OrdinalIgnoreCase)
    {
        "me",
        "skills",
    };

    private static readonly Dictionary<string, SkillCategory> KnownCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Python"] = SkillCategory.ProgrammingLanguages,
        ["Java"] = SkillCategory.ProgrammingLanguages,
        ["C++"] = SkillCategory.ProgrammingLanguages,
        ["JavaScript"] = SkillCategory.ProgrammingLanguages,
        ["JS"] = SkillCategory.ProgrammingLanguages,
        ["TypeScript"] = SkillCategory.ProgrammingLanguages,
        ["TS"] = SkillCategory.ProgrammingLanguages,
        ["Go"] = SkillCategory.ProgrammingLanguages,
        ["Golang"] = SkillCategory.ProgrammingLanguages,
        ["C#"] = SkillCategory.ProgrammingLanguages,
        ["Rust"] = SkillCategory.ProgrammingLanguages,
        ["C"] = SkillCategory.ProgrammingLanguages,
        ["Kotlin"] = SkillCategory.ProgrammingLanguages,
        ["Swift"] = SkillCategory.ProgrammingLanguages,
        ["PHP"] = SkillCategory.ProgrammingLanguages,
        ["Ruby"] = SkillCategory.ProgrammingLanguages,
        ["HTML"] = SkillCategory.FrontendAndWeb,
        ["CSS"] = SkillCategory.FrontendAndWeb,
        ["HTML / CSS"] = SkillCategory.FrontendAndWeb,
        ["React"] = SkillCategory.FrontendAndWeb,
        ["ReactJS"] = SkillCategory.FrontendAndWeb,
        ["Next.js"] = SkillCategory.FrontendAndWeb,
        ["Tailwind CSS"] = SkillCategory.FrontendAndWeb,
        ["Angular"] = SkillCategory.FrontendAndWeb,
        ["Vue.js"] = SkillCategory.FrontendAndWeb,
        ["Node.js"] = SkillCategory.BackendAndApis,
        ["Express.js"] = SkillCategory.BackendAndApis,
        ["Spring Boot"] = SkillCategory.BackendAndApis,
        ["FastAPI"] = SkillCategory.BackendAndApis,
        ["Django"] = SkillCategory.BackendAndApis,
        [".NET"] = SkillCategory.BackendAndApis,
        ["ASP.NET"] = SkillCategory.BackendAndApis,
        ["ASP.NET Core"] = SkillCategory.BackendAndApis,
        ["ASP.NET MVC"] = SkillCategory.BackendAndApis,
        ["ASP.NET Web API"] = SkillCategory.BackendAndApis,
        ["Laravel"] = SkillCategory.BackendAndApis,
        ["REST APIs"] = SkillCategory.BackendAndApis,
        ["GraphQL"] = SkillCategory.BackendAndApis,
        ["React Native"] = SkillCategory.Mobile,
        ["Flutter"] = SkillCategory.Mobile,
        ["Android SDK"] = SkillCategory.Mobile,
        ["SwiftUI"] = SkillCategory.Mobile,
        ["SQL"] = SkillCategory.DataAndDatabases,
        ["MySQL"] = SkillCategory.DataAndDatabases,
        ["PostgreSQL"] = SkillCategory.DataAndDatabases,
        ["Postgres"] = SkillCategory.DataAndDatabases,
        ["MongoDB"] = SkillCategory.DataAndDatabases,
        ["Redis"] = SkillCategory.DataAndDatabases,
        ["Machine Learning"] = SkillCategory.AiAndDataScience,
        ["Deep Learning"] = SkillCategory.AiAndDataScience,
        ["PyTorch"] = SkillCategory.AiAndDataScience,
        ["TensorFlow"] = SkillCategory.AiAndDataScience,
        ["Generative AI"] = SkillCategory.AiAndDataScience,
        ["Pandas"] = SkillCategory.AiAndDataScience,
        ["Git"] = SkillCategory.DevOpsCloudAndTools,
        ["GitHub"] = SkillCategory.DevOpsCloudAndTools,
        ["Visual Studio"] = SkillCategory.DevOpsCloudAndTools,
        ["VS Code"] = SkillCategory.DevOpsCloudAndTools,
        ["Docker"] = SkillCategory.DevOpsCloudAndTools,
        ["AWS"] = SkillCategory.DevOpsCloudAndTools,
        ["Firebase"] = SkillCategory.DevOpsCloudAndTools,
        ["Azure"] = SkillCategory.DevOpsCloudAndTools,
        ["GCP"] = SkillCategory.DevOpsCloudAndTools,
        ["Kubernetes"] = SkillCategory.DevOpsCloudAndTools,
        ["Linux"] = SkillCategory.DevOpsCloudAndTools,
        ["DSA"] = SkillCategory.CoreCs,
        ["System Design"] = SkillCategory.CoreCs,
        ["OS"] = SkillCategory.CoreCs,
        ["CN"] = SkillCategory.CoreCs,
        ["OOP"] = SkillCategory.CoreCs,
        ["DBMS"] = SkillCategory.CoreCs,
        ["MVC Architecture"] = SkillCategory.CoreCs,
    };

    public static bool IsReservedHandle(string? handle) =>
        !string.IsNullOrWhiteSpace(handle) && ReservedHandles.Contains(handle.Trim());

    public static async Task<SkillPassport?> GetOrCreateForUserAsync(
        ISkillPassportRepository passportRepository,
        ISkillCatalogRepository catalogRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        Guid userId,
        bool createLearnerIfMissing,
        CancellationToken cancellationToken)
    {
        var existing = await passportRepository.GetFullByUserIdAsync(userId, trackChanges: false, cancellationToken);
        if (existing != null)
        {
            return existing;
        }

        var user = await userRepository.Get()
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user == null)
        {
            return null;
        }

        var learner = await learnerRepository.Get()
            .Include(l => l.Course)
            .Include(l => l.Institution)
            .Include(l => l.University)
            .Include(l => l.TargetRole)
            .FirstOrDefaultAsync(l => l.UserId == userId, cancellationToken);

        if (learner == null)
        {
            if (!createLearnerIfMissing)
            {
                return null;
            }

            learner = new Learner
            {
                Id = Guid.CreateVersion7(),
                UserId = userId,
                FullName = !string.IsNullOrWhiteSpace(user.UserName) && !user.UserName.Contains('@')
                    ? user.UserName
                    : user.Email?.Split('@')[0] ?? "Learner",
            };

            await learnerRepository.AddAsync(learner, cancellationToken);
        }

        return await EnsureCreatedForLearnerAsync(
            passportRepository,
            catalogRepository,
            learner,
            user,
            cancellationToken);
    }

    public static async Task<SkillPassport> EnsureCreatedForLearnerAsync(
        ISkillPassportRepository passportRepository,
        ISkillCatalogRepository catalogRepository,
        Learner learner,
        SkillOS.Domain.User.User user,
        CancellationToken cancellationToken)
    {
        var baseHandle = BuildSlug(
            !string.IsNullOrWhiteSpace(learner.FullName)
                ? learner.FullName
                : user.UserName.Split('@')[0]);

        var handle = baseHandle;
        var suffix = 1;
        while (IsReservedHandle(handle) ||
               await passportRepository.HandleExistsAsync(handle, null, cancellationToken))
        {
            suffix++;
            handle = $"{baseHandle}-{suffix}";
        }

        var titleBadge =
            learner.TargetRole?.Title ??
            learner.CustomRole ??
            learner.TargetRoles?.FirstOrDefault() ??
            "Competitive Developer";

        var passport = SkillPassport.Create(
            learnerId: learner.Id,
            userId: user.Id,
            publicHandle: handle,
            titleBadge: titleBadge,
            isVerified: true,
            isPublic: true,
            contestsCount: 0,
            awardsCount: 0,
            instituteRank: null,
            totalPoints: 0,
            monthlyGrowthPercent: 0m);

        var onboardingSkills = (learner.Skills ?? [])
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .ToList();

        if (!string.IsNullOrWhiteSpace(learner.LearningLanguage))
        {
            onboardingSkills.Add(learner.LearningLanguage.Trim());
        }

        if (onboardingSkills.Count > 0)
        {
            var activeCatalog = await catalogRepository.GetAllActiveWithCanonicalAsync(cancellationToken);
            var catalogMaps = SkillCatalogSubmissionHelper.BuildLookupMaps(activeCatalog);
            var addedKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var order = 1;

            foreach (var rawName in onboardingSkills)
            {
                var resolved = ResolveFromCatalogOrFallback(rawName, catalogMaps);
                var dedupeKey = $"{resolved.Category}:{resolved.Name}";
                if (!addedKeys.Add(dedupeKey))
                {
                    continue;
                }

                passport.Skills.Add(SkillPassportSkill.Create(
                    passport.Id,
                    resolved.Category,
                    resolved.Name,
                    iconKey: resolved.IconKey,
                    isVerified: false,
                    source: "onboarding",
                    displayOrder: order++));
            }
        }

        return await passportRepository.CreateOrGetExistingAsync(passport, cancellationToken);
    }

    private static (string Name, SkillCategory Category, string IconKey) ResolveFromCatalogOrFallback(
        string rawName,
        SkillCatalogSubmissionHelper.CatalogLookupMaps maps)
    {
        var clean = rawName.Trim();
        if (clean.Length > 80)
        {
            clean = clean[..80];
        }

        if (maps.MergedTargetByName.TryGetValue(clean, out var mergedTarget))
        {
            return (mergedTarget.Name, mergedTarget.Category, mergedTarget.IconKey ?? NormalizeIconKey(mergedTarget.Name));
        }

        if (maps.ActiveByName.TryGetValue(clean, out var existing))
        {
            return (existing.Name, existing.Category, existing.IconKey ?? NormalizeIconKey(existing.Name));
        }

        if (maps.ApprovedByAlias.TryGetValue(clean, out var aliasTarget))
        {
            return (aliasTarget.Name, aliasTarget.Category, aliasTarget.IconKey ?? NormalizeIconKey(aliasTarget.Name));
        }

        return (clean, ResolveCategory(clean), NormalizeIconKey(clean));
    }

    public static SkillCategory ResolveCategory(string skillName) =>
        KnownCategories.TryGetValue(skillName.Trim(), out var category) ? category : SkillCategory.ProgrammingLanguages;

    public static string NormalizeIconKey(string skillName) =>
        skillName.Trim().ToLowerInvariant().Replace("+", "plus").Replace("#", "sharp").Replace(".", "dot").Replace(" ", "-");

    private static string BuildSlug(string raw)
    {
        var lower = raw.Trim().ToLowerInvariant();
        var slug = NonSlugRegex().Replace(lower, "-").Trim('-');
        if (string.IsNullOrWhiteSpace(slug) || IsReservedHandle(slug))
        {
            return "learner";
        }
        return slug[..Math.Min(slug.Length, 50)];
    }
}
