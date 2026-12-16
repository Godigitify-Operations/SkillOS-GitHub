using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesSummary;

/// <summary>Institute totals and the most recently onboarded institutes, newest first.</summary>
public sealed class GetAdminInstitutesSummaryHandler
    : IRequestHandler<GetAdminInstitutesSummaryQuery, ErrorOr<AdminInstitutesSummaryDto>>
{
    private const int RecentCount = 5;

    private readonly IUniversityRepository _universities;
    private readonly ILearnerRepository _learners;

    public GetAdminInstitutesSummaryHandler(IUniversityRepository universities, ILearnerRepository learners)
    {
        _universities = universities;
        _learners = learners;
    }

    public async Task<ErrorOr<AdminInstitutesSummaryDto>> Handle(
        GetAdminInstitutesSummaryQuery request,
        CancellationToken cancellationToken)
    {
        // "This month" is the viewer's calendar month, not UTC's (see ReportingTimeZone).
        var monthStart = ReportingTimeZone.LocalMonthStartUtc(
            ReportingTimeZone.Resolve(request.TimeZone), DateTime.UtcNow);

        var universities = _universities.Get().AsNoTracking().Where(u => !u.IsDeleted);
        var learners = _learners.Get().AsNoTracking().Where(l => !l.IsDeleted);

        var total = await universities.CountAsync(cancellationToken);
        var addedThisMonth = await universities.CountAsync(u => u.CreatedAt >= monthStart, cancellationToken);

        var recent = await universities
            .OrderByDescending(u => u.CreatedAt)
            .Take(RecentCount)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.City,
                u.LogoUrl,
                u.Status,
                StudentsCount = learners.Count(l => l.UniversityId == u.Id),
                ProgrammesCount = u.Programmes.Count(p => !p.IsDeleted),
                u.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        return new AdminInstitutesSummaryDto(
            Total: total,
            AddedThisMonth: addedThisMonth,
            Recent: recent
                .Select(u => new AdminInstituteRowDto(
                    u.Id, u.Name, u.City, u.LogoUrl, u.Status.ToString(), u.StudentsCount, u.ProgrammesCount, u.CreatedAt))
                .ToList());
    }
}
