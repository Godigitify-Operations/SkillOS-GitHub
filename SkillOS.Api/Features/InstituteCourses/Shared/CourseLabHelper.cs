using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

internal static class CourseLabHelper
{
    public static readonly HashSet<string> SupportedAllowedLanguages = Enum.GetValues<LabRuntimeLanguage>()
        .Where(l => l is not LabRuntimeLanguage.HtmlCssJs and not LabRuntimeLanguage.Other)
        .Select(l => l.ToString().ToLowerInvariant())
        .ToHashSet(StringComparer.OrdinalIgnoreCase);

    public static (List<string> AllowedLanguages, LabSubmissionType SubmissionType, string? SetupSql) NormalizeJudgeSettings(
        LabCategory category,
        LabSubmissionType requestedSubmissionType,
        IEnumerable<string>? requestedAllowedLanguages,
        string? requestedSetupSql)
    {
        var isPractice = category == LabCategory.Practice;

        var normalizedLanguages = isPractice
            ? (requestedAllowedLanguages ?? [])
                .Where(l => !string.IsNullOrWhiteSpace(l))
                .Select(l => l.Trim().ToLowerInvariant())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList()
            : [];

        var submissionType = isPractice
            ? LabSubmissionType.Code
            : requestedSubmissionType;

        var setupSql = isPractice && !string.IsNullOrWhiteSpace(requestedSetupSql)
            ? requestedSetupSql
            : null;

        return (normalizedLanguages, submissionType, setupSql);
    }
}
