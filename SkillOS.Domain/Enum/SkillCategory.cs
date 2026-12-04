namespace SkillOS.Domain.Enum;

public enum SkillCategory
{
    ProgrammingLanguages = 1,
    FrontendAndWeb = 2,
    BackendAndApis = 3,
    Mobile = 4,
    DataAndDatabases = 5,
    AiAndDataScience = 6,
    DevOpsCloudAndTools = 7,
    CoreCs = 8
}

public static class SkillCategoryExtensions
{
    public static readonly SkillCategory[] OrderedValues =
    [
        SkillCategory.ProgrammingLanguages,
        SkillCategory.FrontendAndWeb,
        SkillCategory.BackendAndApis,
        SkillCategory.Mobile,
        SkillCategory.DataAndDatabases,
        SkillCategory.AiAndDataScience,
        SkillCategory.DevOpsCloudAndTools,
        SkillCategory.CoreCs,
    ];

    public static string ToDisplayName(this SkillCategory category) => category switch
    {
        SkillCategory.ProgrammingLanguages => "Programming Languages",
        SkillCategory.FrontendAndWeb => "Frontend & Web",
        SkillCategory.BackendAndApis => "Backend & APIs",
        SkillCategory.Mobile => "Mobile",
        SkillCategory.DataAndDatabases => "Data & Databases",
        SkillCategory.AiAndDataScience => "AI & Data Science",
        SkillCategory.DevOpsCloudAndTools => "DevOps, Cloud & Tools",
        SkillCategory.CoreCs => "Core CS",
        _ => System.Enum.IsDefined(category) ? category.ToString() : throw new ArgumentOutOfRangeException(nameof(category), category, "Unknown skill category."),
    };

    public static bool TryParseCategory(string? raw, out SkillCategory category)
    {
        category = SkillCategory.ProgrammingLanguages;
        if (string.IsNullOrWhiteSpace(raw))
            return false;

        var trimmed = raw.Trim();

        if (System.Enum.TryParse<SkillCategory>(trimmed, ignoreCase: true, out var parsed) &&
            System.Enum.IsDefined(parsed))
        {
            category = parsed;
            return true;
        }

        switch (trimmed.ToLowerInvariant())
        {
            case "programming languages":
            case "programming":
                category = SkillCategory.ProgrammingLanguages;
                return true;
            case "frontend & web":
            case "web & app":
                category = SkillCategory.FrontendAndWeb;
                return true;
            case "backend & apis":
                category = SkillCategory.BackendAndApis;
                return true;
            case "mobile":
                category = SkillCategory.Mobile;
                return true;
            case "data & databases":
            case "data & db":
                category = SkillCategory.DataAndDatabases;
                return true;
            case "ai & data science":
                category = SkillCategory.AiAndDataScience;
                return true;
            case "devops, cloud & tools":
            case "tools & cloud":
                category = SkillCategory.DevOpsCloudAndTools;
                return true;
            case "core cs":
                category = SkillCategory.CoreCs;
                return true;
            default:
                return false;
        }
    }

    public static List<SkillCategory> MatchBySearchText(string query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return [];

        var q = query.Trim();
        return OrderedValues
            .Where(c => c.ToDisplayName().Contains(q, StringComparison.OrdinalIgnoreCase))
            .ToList();
    }
}
