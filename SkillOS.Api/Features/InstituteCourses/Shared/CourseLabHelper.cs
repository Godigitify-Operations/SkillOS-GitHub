using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

internal static class CourseLabHelper
{
    public const int MaxRunnerTemplateLength = 131_072;

    public static readonly HashSet<string> SupportedAllowedLanguages = Enum.GetValues<LabRuntimeLanguage>()
        .Where(l => l is not LabRuntimeLanguage.HtmlCssJs and not LabRuntimeLanguage.Other)
        .Select(l => l.ToString().ToLowerInvariant())
        .ToHashSet(StringComparer.OrdinalIgnoreCase);

    public static (
        List<string> AllowedLanguages,
        LabSubmissionType SubmissionType,
        string? SetupSql,
        ProblemFunctionSignature? FunctionSignature,
        Dictionary<string, string>? RunnerTemplateOverrides) NormalizeJudgeSettings(
        LabCategory category,
        LabSubmissionType requestedSubmissionType,
        IEnumerable<string>? requestedAllowedLanguages,
        string? requestedSetupSql,
        ProblemFunctionSignatureDto? requestedFunctionSignature = null,
        IReadOnlyDictionary<string, string>? requestedRunnerOverrides = null)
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

        var functionSignature = isPractice
            ? ContestStarterTemplates.MapFunctionSignature(requestedFunctionSignature)
            : null;

        var runnerOverrides = isPractice && functionSignature is not null
            ? ContestStarterTemplates.GetExplicitRunnerOverrides(requestedRunnerOverrides, functionSignature) is { } explicitOverrides
                ? new Dictionary<string, string>(explicitOverrides, StringComparer.OrdinalIgnoreCase)
                : null
            : null;

        return (normalizedLanguages, submissionType, setupSql, functionSignature, runnerOverrides);
    }

    public static bool AreValidRunnerOverrides(IReadOnlyDictionary<string, string>? templates) =>
        templates is null || templates.All(template =>
            !string.IsNullOrWhiteSpace(template.Key)
            && template.Value is not null
            && template.Value.Length <= MaxRunnerTemplateLength
            && template.Value.Contains(ContestStarterTemplates.LearnerCodePlaceholder, StringComparison.Ordinal));

    public static bool IsValidFunctionSignature(ProblemFunctionSignatureDto? sig) =>
        sig is null || (
            !string.IsNullOrWhiteSpace(sig.FunctionName)
            && sig.FunctionName.Length <= 64
            && ContestStarterTemplates.IsValidFunctionIdentifier(sig.FunctionName)
            && ContestStarterTemplates.IsValidReturnType(sig.ReturnType)
            && (sig.Parameters is null || (sig.Parameters.Count <= 16 && sig.Parameters.All(param => param is not null
                && !string.IsNullOrWhiteSpace(param.Name)
                && param.Name.Length <= 64
                && ContestStarterTemplates.IsValidFunctionIdentifier(param.Name)
                && ContestStarterTemplates.IsValidParamType(param.Type)))));

    public static bool CanRunFunctionLab(
        ProblemFunctionSignatureDto? signature,
        IReadOnlyList<string>? allowedLanguages,
        IReadOnlyDictionary<string, string>? runnerOverrides) =>
        ContestStarterTemplates.RunnerOverridesMatchLanguages(runnerOverrides, allowedLanguages, "algorithms")
        && ContestStarterTemplates.CanRunFunctionProblem(signature, allowedLanguages, "algorithms", runnerOverrides);
}
