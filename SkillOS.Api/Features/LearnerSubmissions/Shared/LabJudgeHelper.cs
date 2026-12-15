using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.LearnerSubmissions.Shared;

internal static class LabJudgeHelper
{
    public const int MaxSourceCodeLength = 100_000;

    public static string NormalizeLanguage(string? requestLanguage, LabRuntimeLanguage? labLanguage)
    {
        var raw = !string.IsNullOrWhiteSpace(requestLanguage)
            ? requestLanguage.Trim()
            : labLanguage?.ToString() ?? "python";

        return raw.ToLowerInvariant() switch
        {
            "csharp" or "c#" => "csharp",
            "cpp" or "c++" => "cpp",
            "javascript" or "js" => "javascript",
            "typescript" or "ts" => "typescript",
            "python" or "py" => "python",
            "java" => "java",
            "sql" => "sql",
            "go" or "golang" => "go",
            _ => raw.ToLowerInvariant(),
        };
    }

    public static Error? ValidateLanguage(string language, CourseLab lab, IStringLocalizer localizer)
    {
        if (lab.AllowedLanguages.Count > 0)
        {
            if (!lab.AllowedLanguages.Any(l => string.Equals(l, language, StringComparison.OrdinalIgnoreCase)))
            {
                return Error.Validation(
                    ErrorCodes.Submission.LanguageNotAllowed,
                    localizer[ErrorCodes.Submission.LanguageNotAllowed, language]);
            }

            return null;
        }

        if (lab.RuntimeLanguage.HasValue)
        {
            var expected = NormalizeLanguage(null, lab.RuntimeLanguage);
            if (!string.Equals(expected, language, StringComparison.OrdinalIgnoreCase))
            {
                return Error.Validation(
                    ErrorCodes.Submission.LanguageNotAllowed,
                    localizer[ErrorCodes.Submission.LanguageNotAllowed, language]);
            }
        }

        return null;
    }

    public static List<JudgeBoxTestCaseInput> ToJudgeBoxTestCases(IEnumerable<LabTestCase> testCases, bool includeHidden)
    {
        return testCases
            .Where(tc => tc.IsActive && !tc.IsDeleted && (includeHidden || !tc.IsHidden))
            .OrderBy(tc => tc.OrderIndex)
            .Select(tc => new JudgeBoxTestCaseInput(
                TestCaseId: tc.Id.ToString(),
                Input: tc.Input,
                ExpectedOutput: tc.ExpectedOutput,
                PointsWeight: Math.Max(0, tc.PointsWeight),
                IsHidden: tc.IsHidden))
            .ToList();
    }

    public static List<SubmissionTestResultDto> BuildSubmissionTestResults(
        IReadOnlyList<LabTestCase> testCases,
        JudgeBoxEvaluateResponse response)
    {
        var caseMap = testCases.ToDictionary(tc => tc.Id.ToString(), StringComparer.OrdinalIgnoreCase);

        return response.Results.Select((r, idx) =>
        {
            caseMap.TryGetValue(r.TestCaseId, out var tc);
            var isHidden = tc?.IsHidden ?? false;
            var title = tc?.Title ?? $"Test Case {idx + 1}";

            string? details = null;
            var detailsMono = false;
            if (isHidden)
            {
                details = "Hidden test case";
            }
            else if (!string.IsNullOrWhiteSpace(r.ErrorOutput))
            {
                details = r.ErrorOutput;
                detailsMono = true;
            }
            else if (!r.Passed)
            {
                details = $"Expected: {tc?.ExpectedOutput ?? string.Empty}\nActual: {r.ActualOutput}";
                detailsMono = true;
            }

            return new SubmissionTestResultDto
            {
                Name = isHidden ? $"{title} (Hidden)" : title,
                Passed = r.Passed,
                ResultLabel = r.Verdict,
                Time = $"{r.RuntimeMs} ms",
                Details = details,
                DetailsMono = detailsMono,
            };
        }).ToList();
    }
}
