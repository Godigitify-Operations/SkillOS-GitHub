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

            var displayName = !string.IsNullOrWhiteSpace(user.UserName) && !user.UserName.Contains('@')
                ? user.UserName
                : "Learner";

            var newLearner = new Learner
            {
                Id = Guid.CreateVersion7(),
                UserId = userId,
                FullName = displayName,
            };

            learner = await learnerRepository.CreateOrGetExistingByUserIdAsync(newLearner, cancellationToken);
            if (learner == null)
            {
                return null;
            }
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
                : (!string.IsNullOrWhiteSpace(user.UserName) && !user.UserName.Contains('@')
                    ? user.UserName
                    : "learner"));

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
            isPublic: false,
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
            var matchedCatalog = await catalogRepository.GetLookupItemsByNamesOrAliasesAsync(onboardingSkills, cancellationToken);
            var catalogMaps = SkillCatalogSubmissionHelper.BuildLookupMaps(matchedCatalog);
            var addedNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var order = 1;

            foreach (var rawName in onboardingSkills.Take(SkillCatalogSubmissionHelper.MaxSkillsPerPassport))
            {
                var clean = SkillCatalogSubmissionHelper.NormalizeInputName(rawName);
                var resolved = SkillCatalogSubmissionHelper.TryResolveFromMaps(clean, null, catalogMaps, out var match)
                    ? (match.Name, match.Category, match.IconKey)
                    : (clean, ResolveCategory(clean), NormalizeIconKey(clean));

                if (!addedNames.Add(resolved.Item1))
                {
                    continue;
                }

                passport.Skills.Add(SkillPassportSkill.Create(
                    passport.Id,
                    resolved.Item2,
                    resolved.Item1,
                    iconKey: resolved.Item3,
                    isVerified: false,
                    source: "onboarding",
                    displayOrder: order++));
            }
        }

        const int maxHandleRetries = 5;
        for (var attempt = 0; attempt < maxHandleRetries; attempt++)
        {
            var (created, handleConflict) = await passportRepository.TryCreateOrGetExistingAsync(passport, cancellationToken);
            if (!handleConflict && created != null)
            {
                return created;
            }

            // Cross-user handle collision under concurrency: mint a fresh non-colliding suffix and retry.
            var randomSuffix = Guid.NewGuid().ToString("N")[..4];
            var maxBaseLen = Math.Max(1, 50 - 5);
            var truncatedBase = baseHandle.Length > maxBaseLen ? baseHandle[..maxBaseLen].TrimEnd('-') : baseHandle;
            passport.UpdateSettings($"{truncatedBase}-{randomSuffix}", null, null);
        }

        throw new InvalidOperationException("Failed to allocate a unique Skill Passport handle after retries.");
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
