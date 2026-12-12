using System.Net;
using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Shared;

public static class CodeStudioRules
{
    public const int MaxSourceCodeLength = 100_000;
    public const int MaxStdinLength = 65_536;
    public const int MaxSetupSqlLength = 65_536;
    public const int MaxTestCasesPerRequest = 50;
    public const int MaxTestCaseTextLength = 4_096;
    public const int MaxTotalPointsWeight = 10_000;

    public static readonly HashSet<string> SupportedLanguages = new(StringComparer.OrdinalIgnoreCase)
    {
        "c", "cpp", "c++", "csharp", "c#", "cs",
        "go", "java", "javascript", "js", "node",
        "python", "py", "rust", "typescript", "ts",
        "sql", "sqlite"
    };

    public static bool IsSupportedLanguage(string? language) =>
        !string.IsNullOrWhiteSpace(language) && SupportedLanguages.Contains(language.Trim());

    public static Error MapJudgeBoxError(JudgeBoxException ex, IStringLocalizer localizer)
    {
        if (ex.IsTimeout || ex.StatusCode == HttpStatusCode.GatewayTimeout)
        {
            return Error.Failure(
                ErrorCodes.CodeStudio.JudgeTimedOut,
                localizer[ErrorCodes.CodeStudio.JudgeTimedOut]);
        }

        return ex.StatusCode switch
        {
            HttpStatusCode.BadRequest => Error.Validation(
                ErrorCodes.CodeStudio.JudgeBadRequest,
                localizer[ErrorCodes.CodeStudio.JudgeBadRequest]),
            HttpStatusCode.TooManyRequests => Error.Failure(
                ErrorCodes.CodeStudio.JudgeRateLimited,
                localizer[ErrorCodes.CodeStudio.JudgeRateLimited]),
            HttpStatusCode.ServiceUnavailable => Error.Failure(
                ErrorCodes.CodeStudio.JudgeUnavailable,
                localizer[ErrorCodes.CodeStudio.JudgeUnavailable]),
            _ => Error.Failure(
                ErrorCodes.CodeStudio.JudgeExecutionFailed,
                localizer[ErrorCodes.CodeStudio.JudgeExecutionFailed])
        };
    }
}
