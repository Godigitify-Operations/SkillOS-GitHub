using TimeZoneConverter;

namespace SkillOS.Api.Shared;

/// <summary>
/// Calendar boundaries ("this month", "per month") for reports, in the viewer's time zone rather than
/// UTC. Without it, a signup at 03:00 IST on the 1st counts toward the previous month for the first
/// 5½ hours of every month. Timestamps stay UTC in the database; only the bucket edges move.
/// </summary>
public static class ReportingTimeZone
{
    /// <summary>The business time zone, used when a request names none — the same default cohorts use.</summary>
    public const string Default = "Asia/Kolkata";

    /// <summary>Resolves an IANA (or Windows) zone id; a missing id means <see cref="Default"/>.</summary>
    public static bool TryResolve(string? id, out TimeZoneInfo timeZone)
    {
        var zoneId = string.IsNullOrWhiteSpace(id) ? Default : id.Trim();
        return TZConvert.TryGetTimeZoneInfo(zoneId, out timeZone!)
            || TimeZoneInfo.TryFindSystemTimeZoneById(zoneId, out timeZone!);
    }

    /// <summary>For handlers: the validator has already rejected an id that does not resolve.</summary>
    public static TimeZoneInfo Resolve(string? id)
    {
        return TryResolve(id, out var timeZone)
            ? timeZone
            : throw new ArgumentException($"Unknown time zone '{id}'.", nameof(id));
    }

    /// <summary>
    /// The UTC instant at which the local calendar month <paramref name="monthsBack"/> months before the
    /// current one began. 0 is the start of this month.
    /// </summary>
    public static DateTime LocalMonthStartUtc(TimeZoneInfo timeZone, DateTime utcNow, int monthsBack = 0)
    {
        var localNow = TimeZoneInfo.ConvertTimeFromUtc(utcNow, timeZone);
        var localStart = new DateTime(localNow.Year, localNow.Month, 1, 0, 0, 0, DateTimeKind.Unspecified)
            .AddMonths(-monthsBack);

        // A zone whose DST change falls at midnight has no 00:00 that day; the month starts at the
        // first minute that exists.
        while (timeZone.IsInvalidTime(localStart))
        {
            localStart = localStart.AddMinutes(30);
        }

        return TimeZoneInfo.ConvertTimeToUtc(localStart, timeZone);
    }
}
