namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestStatusRules
{
    public static readonly HashSet<string> ValidStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "draft",
        "upcoming",
        "live",
        "ended",
    };

    public static readonly HashSet<string> ValidCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "sprint",
        "exam",
        "hackathon",
        "lab",
        "sql",
        "placement",
    };

    public static readonly HashSet<string> ValidScoringModels = new(StringComparer.OrdinalIgnoreCase)
    {
        "ioi",
        "icpc",
    };

    public static readonly HashSet<string> ValidScoringStyles = new(StringComparer.OrdinalIgnoreCase)
    {
        "icpc",
        "accuracy",
        "passfail",
    };

    public static readonly HashSet<string> ValidScopes = new(StringComparer.OrdinalIgnoreCase)
    {
        "private",
        "public",
    };

    private static readonly Dictionary<string, HashSet<string>> AllowedTransitions = new(StringComparer.OrdinalIgnoreCase)
    {
        ["draft"] = new(StringComparer.OrdinalIgnoreCase) { "upcoming", "live" },
        ["upcoming"] = new(StringComparer.OrdinalIgnoreCase) { "live", "draft" },
        ["live"] = new(StringComparer.OrdinalIgnoreCase) { "ended" },
        ["ended"] = new(StringComparer.OrdinalIgnoreCase),
    };

    public static bool CanTransition(string currentStatus, string targetStatus)
    {
        if (string.Equals(currentStatus, targetStatus, StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return AllowedTransitions.TryGetValue(currentStatus, out var allowed) && allowed.Contains(targetStatus);
    }
}
