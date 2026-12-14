namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestStatusRules
{
    public const int MaxSourceCodeLength = 100_000;
    public const int MaxTestCasesPerProblem = 50;
    public const int MaxTestCaseTextLength = 4_096;
    public const int MaxTestCaseSetupSqlLength = 65_536;
    public const int MaxTotalTestCasePoints = 10_000;
    public const int DefaultGracePeriodMinutes = 5;

    public static int GetGraceMinutes(bool gracePeriodEnabled) =>
        gracePeriodEnabled ? DefaultGracePeriodMinutes : 0;

    public static DateTime NormalizeUtc(DateTime dt) =>
        dt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(dt, DateTimeKind.Utc)
            : dt.ToUniversalTime();

    /// <summary>
    /// Resolves the live effective status of a contest from its persisted status and UTC schedule
    /// so scheduled contests automatically transition from upcoming -> live -> ended at their
    /// configured timestamps even without a manual admin click.
    /// </summary>
    public static string ResolveEffectiveStatus(
        string storedStatus,
        DateTime startAtUtc,
        DateTime? endAtUtc,
        int durationMinutes,
        bool gracePeriodEnabled,
        DateTime nowUtc)
    {
        if (string.Equals(storedStatus, "draft", StringComparison.OrdinalIgnoreCase))
        {
            return "draft";
        }

        if (string.Equals(storedStatus, "ended", StringComparison.OrdinalIgnoreCase))
        {
            return "ended";
        }

        var normalizedStart = NormalizeUtc(startAtUtc);
        var effectiveEnd = endAtUtc.HasValue
            ? NormalizeUtc(endAtUtc.Value)
            : normalizedStart.AddMinutes(durationMinutes + GetGraceMinutes(gracePeriodEnabled));

        if (nowUtc >= effectiveEnd)
        {
            return "ended";
        }

        if (string.Equals(storedStatus, "upcoming", StringComparison.OrdinalIgnoreCase))
        {
            return nowUtc >= normalizedStart ? "live" : "upcoming";
        }

        if (string.Equals(storedStatus, "live", StringComparison.OrdinalIgnoreCase))
        {
            return "live";
        }

        return storedStatus;
    }

    public static string ResolveEffectiveStatus(
        SkillOS.Domain.InstituteContests.InstituteContest contest,
        DateTime nowUtc) =>
        ResolveEffectiveStatus(
            contest.Status,
            contest.StartAtUtc,
            contest.EndAtUtc,
            contest.DurationMinutes,
            contest.GracePeriodEnabled,
            nowUtc);

    public static readonly HashSet<string> ValidStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "draft",
        "upcoming",
        "live",
        "ended",
    };

    public static readonly HashSet<string> AllowedVerdicts = new(StringComparer.OrdinalIgnoreCase)
    {
        "Accepted",
        "Partial",
        "Wrong Answer",
        "Time Limit Exceeded",
        "Memory Limit Exceeded",
        "Compilation Error",
        "Runtime Error",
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

    public const int IntegrityEventCooldownSeconds = 10;
    public const int MaxIntegrityAlertsPerParticipant = 100;
    public const int MaxAudioOrMultiFaceViolations = 2;

    public static readonly Dictionary<string, (string Severity, bool IncrementTabSwitch)> IntegritySignalPolicies =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["tab_switch"] = ("warning", true),
            ["window_blur"] = ("warning", true),
            ["visibility_hidden"] = ("warning", true),
            ["fullscreen_exit"] = ("high", false),
            ["clipboard_paste"] = ("high", false),
            ["screenshot_attempt"] = ("high", false),
            ["devtools_open"] = ("high", false),
            ["multi_session"] = ("high", false),
            ["screen_share_stopped"] = ("high", false),
            ["camera_stopped"] = ("high", false),
            ["camera_denied"] = ("high", false),
            ["mic_stopped"] = ("warning", false),
            ["mic_denied"] = ("warning", false),
            ["no_face_detected"] = ("warning", false),
            ["multiple_faces_detected"] = ("high", false),
            ["speech_detected"] = ("warning", false),
        };

    public static (string Severity, bool IncrementTabSwitch) ResolveIntegrityPolicy(string signal) =>
        IntegritySignalPolicies.TryGetValue(signal.Trim(), out var policy)
            ? policy
            : ("warning", false);

    public static int ComputeSubmissionScore(string scoringStyle, string verdict, int requestedScore, int maxPoints)
    {
        if (string.Equals(verdict, "Accepted", StringComparison.OrdinalIgnoreCase))
        {
            return maxPoints;
        }

        if (string.Equals(verdict, "Partial", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(scoringStyle, "passfail", StringComparison.OrdinalIgnoreCase))
        {
            return Math.Clamp(requestedScore, 0, maxPoints);
        }

        return 0;
    }

    public static int ComputePenaltySeconds(string scoringStyle, int acceptedPenaltySeconds, int wrongAttemptsBeforeAc)
    {
        if (string.Equals(scoringStyle, "accuracy", StringComparison.OrdinalIgnoreCase))
        {
            return 0;
        }

        if (string.Equals(scoringStyle, "passfail", StringComparison.OrdinalIgnoreCase))
        {
            return acceptedPenaltySeconds;
        }

        // Default ICPC: elapsed minutes + 5-minute (300s) penalty per wrong attempt before first AC.
        return acceptedPenaltySeconds + (wrongAttemptsBeforeAc * 300);
    }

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
