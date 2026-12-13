using System.Globalization;
using System.Linq.Expressions;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerStats;

/// <summary>
/// Platform-wide student totals and the last twelve months of registrations, for the super admin.
/// Not tenant-scoped: ManageLearners is a console menu, the same grant the Students screen uses.
/// Months are calendar months in the requested time zone (see <see cref="ReportingTimeZone"/>).
/// </summary>
public sealed class GetAdminLearnerStatsHandler
    : IRequestHandler<GetAdminLearnerStatsQuery, ErrorOr<AdminLearnerStatsDto>>
{
    private const int RegistrationMonths = 12;

    private readonly ILearnerRepository _learners;

    public GetAdminLearnerStatsHandler(ILearnerRepository learners)
    {
        _learners = learners;
    }

    public async Task<ErrorOr<AdminLearnerStatsDto>> Handle(
        GetAdminLearnerStatsQuery request,
        CancellationToken cancellationToken)
    {
        var timeZone = ReportingTimeZone.Resolve(request.TimeZone);
        var now = DateTime.UtcNow;

        // UTC instant each local month began, oldest first; the last one is this month.
        var monthStarts = Enumerable.Range(0, RegistrationMonths)
            .Select(i => ReportingTimeZone.LocalMonthStartUtc(timeZone, now, RegistrationMonths - 1 - i))
            .ToList();

        var learners = _learners.Get().AsNoTracking().Where(l => !l.IsDeleted);

        var total = await learners.CountAsync(cancellationToken);

        // One query: each row is bucketed by a CASE over the exact UTC month edges, so DST zones and
        // half-hour offsets (IST) bucket correctly without translating time-zone functions to SQL.
        var windowStart = monthStarts[0];
        var counts = await learners
            .Where(l => l.CreatedAt >= windowStart)
            .GroupBy(BucketByMonth(monthStarts))
            .Select(g => new { Bucket = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Bucket, x => x.Count, cancellationToken);

        var registrations = monthStarts
            .Select((startUtc, i) =>
            {
                var local = TimeZoneInfo.ConvertTimeFromUtc(startUtc, timeZone);
                return new AdminLearnerRegistrationPointDto(
                    Year: local.Year,
                    Month: local.Month,
                    Label: local.ToString("MMM", CultureInfo.InvariantCulture),
                    Count: counts.GetValueOrDefault(i, 0));
            })
            .ToList();

        return new AdminLearnerStatsDto(
            Total: total,
            AddedThisMonth: registrations[^1].Count,
            Registrations: registrations);
    }

    /// <summary>
    /// <c>l =&gt; l.CreatedAt &gt;= starts[n-1] ? n-1 : … : l.CreatedAt &gt;= starts[0] ? 0 : -1</c>,
    /// which EF translates to a single SQL CASE.
    /// </summary>
    private static Expression<Func<Learner, int>> BucketByMonth(IReadOnlyList<DateTime> starts)
    {
        var learner = Expression.Parameter(typeof(Learner), "l");
        var createdAt = Expression.Property(learner, nameof(Learner.CreatedAt));

        Expression body = Expression.Constant(-1);
        for (var i = 0; i < starts.Count; i++)
        {
            body = Expression.Condition(
                Expression.GreaterThanOrEqual(createdAt, Expression.Constant(starts[i])),
                Expression.Constant(i),
                body);
        }

        return Expression.Lambda<Func<Learner, int>>(body, learner);
    }
}
