using System.Linq.Expressions;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestStatusRules
{
    public sealed record ContestStatusProjection(string Status, DateTime StartAtUtc, DateTime EffectiveEndAtUtc);

    public static readonly Expression<Func<InstituteContest, DateTime>> EffectiveEndAtUtcExpression =
        c => c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? DefaultGracePeriodMinutes : 0));

    public static IQueryable<ContestStatusProjection> ProjectStatusWithEffectiveEnd(
        this IQueryable<InstituteContest> query)
    {
        var param = EffectiveEndAtUtcExpression.Parameters[0];
        var ctor = typeof(ContestStatusProjection).GetConstructor([typeof(string), typeof(DateTime), typeof(DateTime)])!;
        var statusProp = Expression.Property(param, nameof(InstituteContest.Status));
        var startProp = Expression.Property(param, nameof(InstituteContest.StartAtUtc));
        var newExpr = Expression.New(
            ctor,
            [statusProp, startProp, EffectiveEndAtUtcExpression.Body],
            [
                typeof(ContestStatusProjection).GetProperty(nameof(ContestStatusProjection.Status))!,
                typeof(ContestStatusProjection).GetProperty(nameof(ContestStatusProjection.StartAtUtc))!,
                typeof(ContestStatusProjection).GetProperty(nameof(ContestStatusProjection.EffectiveEndAtUtc))!,
            ]);
        var selector = Expression.Lambda<Func<InstituteContest, ContestStatusProjection>>(newExpr, param);
        return query.Select(selector);
    }

    public static Expression<Func<InstituteContest, bool>> IsEndedAt(DateTime nowUtc) =>
        BuildContestPredicate(
            (c, end) => Expression.OrElse(
                Expression.Equal(Expression.Property(c, nameof(InstituteContest.Status)), Expression.Constant("ended")),
                Expression.AndAlso(
                    Expression.NotEqual(Expression.Property(c, nameof(InstituteContest.Status)), Expression.Constant("draft")),
                    Expression.GreaterThanOrEqual(Expression.Constant(nowUtc), end))));

    public static Expression<Func<InstituteContest, bool>> IsUpcomingAt(DateTime nowUtc) =>
        BuildContestPredicate(
            (c, end) => Expression.AndAlso(
                Expression.Equal(Expression.Property(c, nameof(InstituteContest.Status)), Expression.Constant("upcoming")),
                Expression.AndAlso(
                    Expression.LessThan(Expression.Constant(nowUtc), Expression.Property(c, nameof(InstituteContest.StartAtUtc))),
                    Expression.LessThan(Expression.Constant(nowUtc), end))));

    public static Expression<Func<InstituteContest, bool>> IsLiveAt(DateTime nowUtc) =>
        BuildContestPredicate(
            (c, end) => Expression.AndAlso(
                Expression.OrElse(
                    Expression.Equal(Expression.Property(c, nameof(InstituteContest.Status)), Expression.Constant("live")),
                    Expression.AndAlso(
                        Expression.Equal(Expression.Property(c, nameof(InstituteContest.Status)), Expression.Constant("upcoming")),
                        Expression.GreaterThanOrEqual(Expression.Constant(nowUtc), Expression.Property(c, nameof(InstituteContest.StartAtUtc))))),
                Expression.LessThan(Expression.Constant(nowUtc), end)));

    public static Expression<Func<InstituteContestParticipant, bool>> IsParticipantContestLive(DateTime nowUtc)
    {
        var liveExpr = IsLiveAt(nowUtc);
        var pParam = Expression.Parameter(typeof(InstituteContestParticipant), "p");
        var contestProp = Expression.Property(pParam, nameof(InstituteContestParticipant.Contest));
        var replaced = new ReplaceExpressionVisitor(liveExpr.Parameters[0], contestProp).Visit(liveExpr.Body)!;
        return Expression.Lambda<Func<InstituteContestParticipant, bool>>(replaced, pParam);
    }

    private static Expression<Func<InstituteContest, bool>> BuildContestPredicate(
        Func<ParameterExpression, Expression, Expression> bodyFactory)
    {
        var param = EffectiveEndAtUtcExpression.Parameters[0];
        return Expression.Lambda<Func<InstituteContest, bool>>(
            bodyFactory(param, EffectiveEndAtUtcExpression.Body),
            param);
    }

    private sealed class ReplaceExpressionVisitor(Expression from, Expression to) : ExpressionVisitor
    {
        public override Expression? Visit(Expression? node) =>
            node == from ? to : base.Visit(node);
    }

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

    public static bool IsRegistrationOpen(string phase) =>
        string.Equals(phase, "upcoming", StringComparison.OrdinalIgnoreCase)
        || string.Equals(phase, "live", StringComparison.OrdinalIgnoreCase);

    public static string ResolveStudentStatus(
        bool isJoined,
        bool hasSubmitted,
        bool isCancelled) =>
        isCancelled ? "cancelled"
        : hasSubmitted ? "submitted"
        : isJoined ? "enrolled"
        : "not_enrolled";

    public static string ResolveStudentAction(
        string phase,
        bool registrationOpen,
        string studentStatus)
    {
        if (string.Equals(studentStatus, "cancelled", StringComparison.OrdinalIgnoreCase)) return "contact_admin";
        if (string.Equals(studentStatus, "submitted", StringComparison.OrdinalIgnoreCase)) return "view_results";
        if (string.Equals(phase, "ended", StringComparison.OrdinalIgnoreCase)) return "contest_ended";
        if (string.Equals(phase, "upcoming", StringComparison.OrdinalIgnoreCase))
        {
            return string.Equals(studentStatus, "enrolled", StringComparison.OrdinalIgnoreCase)
                ? "upcoming"
                : registrationOpen ? "enroll" : "registration_closed";
        }

        if (string.Equals(phase, "live", StringComparison.OrdinalIgnoreCase))
        {
            return string.Equals(studentStatus, "enrolled", StringComparison.OrdinalIgnoreCase)
                ? "proceed"
                : registrationOpen ? "enroll" : "registration_closed";
        }

        return "unavailable";
    }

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

    public const int IntegrityEventCooldownSeconds = 6;
    public const int AudioIntegrityEventCooldownSeconds = 15;

    public static int GetIntegrityEventCooldownSeconds(string signal) =>
        string.Equals(signal.Trim(), "speech_detected", StringComparison.OrdinalIgnoreCase)
            ? AudioIntegrityEventCooldownSeconds
            : IntegrityEventCooldownSeconds;
    public const int MaxIntegrityAlertsPerParticipant = 100;
    public const int MaxViolationsBeforeCancellation = 2;

    public static readonly Dictionary<string, string> CancellationSignals =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["tab_switch"] = "Test cancelled: switched away from the test.",
            ["visibility_hidden"] = "Test cancelled: the test tab was hidden or changed.",
            ["window_blur"] = "Test cancelled: the test window lost focus.",
            ["screenshot_attempt"] = "Test cancelled: screenshot attempt detected.",
            ["phone_detected"] = "Test cancelled: a phone was detected.",
            ["multiple_faces_detected"] = "Test cancelled: multiple faces detected.",
            ["speech_detected"] = "Test cancelled: audio or speech detected.",
        };

    public static string GetCancellationSignalKey(string signal) => signal.Trim().ToLowerInvariant() switch
    {
        "tab_switch" or "visibility_hidden" or "window_blur" => "tab_change",
        _ => signal.Trim().ToLowerInvariant(),
    };

    public static readonly Dictionary<string, (string Severity, bool IncrementTabSwitch)> IntegritySignalPolicies =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["tab_switch"] = ("warning", true),
            ["window_blur"] = ("warning", true),
            ["visibility_hidden"] = ("warning", true),
            ["fullscreen_exit"] = ("high", false),
            ["clipboard_paste"] = ("high", false),
            ["screenshot_attempt"] = ("high", false),
            ["phone_detected"] = ("high", false),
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
