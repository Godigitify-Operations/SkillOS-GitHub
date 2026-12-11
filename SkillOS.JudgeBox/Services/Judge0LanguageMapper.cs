namespace SkillOS.JudgeBox.Services;

/// <summary>
/// Maps SkillOS language identifiers to RapidAPI Judge0 CE language IDs.
/// </summary>
public static class Judge0LanguageMapper
{
    private static readonly Dictionary<string, int> LanguageMap = new(StringComparer.OrdinalIgnoreCase)
    {
        ["c"] = 50,
        ["cpp"] = 54,
        ["c++"] = 54,
        ["csharp"] = 51,
        ["c#"] = 51,
        ["cs"] = 51,
        ["go"] = 60,
        ["java"] = 62,
        ["javascript"] = 63,
        ["js"] = 63,
        ["node"] = 63,
        ["python"] = 71,
        ["py"] = 71,
        ["rust"] = 73,
        ["typescript"] = 74,
        ["ts"] = 74,
        ["sql"] = 82,
        ["sqlite"] = 82,
    };

    public static bool TryGetLanguageId(string language, out int languageId)
    {
        if (string.IsNullOrWhiteSpace(language))
        {
            languageId = 0;
            return false;
        }

        return LanguageMap.TryGetValue(language.Trim(), out languageId);
    }

    public static bool IsSql(string language) =>
        !string.IsNullOrWhiteSpace(language) &&
        (language.Trim().Equals("sql", StringComparison.OrdinalIgnoreCase) ||
         language.Trim().Equals("sqlite", StringComparison.OrdinalIgnoreCase));

    public static IReadOnlyCollection<string> SupportedLanguages => LanguageMap.Keys;
}
