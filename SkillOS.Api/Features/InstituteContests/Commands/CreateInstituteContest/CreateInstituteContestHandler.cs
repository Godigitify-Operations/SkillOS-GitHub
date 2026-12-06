using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateInstituteContest;

public sealed class CreateInstituteContestHandler
    : IRequestHandler<CreateInstituteContestCommand, ErrorOr<InstituteContestDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IUserRepository _users;
    private readonly ICohortRepository _cohorts;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ILearnerRepository _learners;
    private readonly UserContext _userContext;

    public CreateInstituteContestHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        ICohortRepository cohorts,
        IProgrammeCourseRepository programmeCourses,
        ILearnerRepository learners,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _cohorts = cohorts;
        _programmeCourses = programmeCourses;
        _learners = learners;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestDto>> Handle(
        CreateInstituteContestCommand request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;
        var slug = request.Slug.Trim().ToLowerInvariant();
        var code = request.Code.Trim().ToUpperInvariant();

        var slugOrCodeExists = await _contests.ExistsAsync(
            c => c.UniversityId == universityId && !c.IsDeleted && (c.Slug == slug || c.Code == code),
            cancellationToken);

        if (slugOrCodeExists)
        {
            return Error.Conflict(
                ErrorCodes.Validation.InvalidRequest,
                "A contest with this slug or code already exists for your institute.");
        }

        // Validate referenced cohorts belong to the caller's university.
        var distinctCohortIds = request.CohortIds.Distinct().ToList();
        var cohortEntities = distinctCohortIds.Count == 0
            ? new List<SkillOS.Domain.Universities.Cohort>()
            : await _cohorts.Get()
                .AsNoTracking()
                .Where(c => c.UniversityId == universityId && !c.IsDeleted && distinctCohortIds.Contains(c.Id))
                .ToListAsync(cancellationToken);

        if (cohortEntities.Count != distinctCohortIds.Count)
        {
            return Error.Validation(
                ErrorCodes.Validation.InvalidRequest,
                "One or more selected cohorts do not belong to your institute.");
        }

        // Validate optional ProgrammeCourseId belongs to the caller's university (accepts ProgrammeCourse.Id, or an unambiguous Course.Id).
        Guid? resolvedProgrammeCourseId = null;
        if (request.ProgrammeCourseId.HasValue)
        {
            var matchedById = await _programmeCourses.Get()
                .AsNoTracking()
                .Where(
                    pc => !pc.IsDeleted
                       && pc.Programme != null
                       && pc.Programme.UniversityId == universityId
                       && pc.Id == request.ProgrammeCourseId.Value)
                .Select(pc => new { pc.Id })
                .FirstOrDefaultAsync(cancellationToken);

            if (matchedById is not null)
            {
                resolvedProgrammeCourseId = matchedById.Id;
            }
            else
            {
                var matchedByCourseId = await _programmeCourses.Get()
                    .AsNoTracking()
                    .Where(
                        pc => !pc.IsDeleted
                           && pc.Programme != null
                           && pc.Programme.UniversityId == universityId
                           && pc.CourseId == request.ProgrammeCourseId.Value)
                    .Select(pc => new { pc.Id })
                    .Take(2)
                    .ToListAsync(cancellationToken);

                if (matchedByCourseId.Count == 0)
                {
                    return Error.Validation(
                        ErrorCodes.Validation.InvalidRequest,
                        "Selected course does not belong to your institute.");
                }

                if (matchedByCourseId.Count > 1)
                {
                    return Error.Validation(
                        ErrorCodes.Validation.InvalidRequest,
                        "Selected course belongs to multiple programme offerings; please specify the programme course ID.");
                }

                resolvedProgrammeCourseId = matchedByCourseId[0].Id;
            }
        }

        var duplicateProblemCode = request.Problems
            .GroupBy(p => p.Code.Trim().ToUpperInvariant())
            .Any(g => g.Count() > 1);
        if (duplicateProblemCode)
        {
            return Error.Validation(
                ErrorCodes.Validation.InvalidRequest,
                "Problem codes within a contest must be unique.");
        }

        var contest = new InstituteContest
        {
            Id = Guid.NewGuid(),
            UniversityId = universityId,
            Slug = slug,
            Code = code,
            Title = request.Title.Trim(),
            Subtitle = string.IsNullOrWhiteSpace(request.Subtitle) ? null : request.Subtitle.Trim(),
            SeriesName = string.IsNullOrWhiteSpace(request.SeriesName) ? null : request.SeriesName.Trim(),
            Guidelines = string.IsNullOrWhiteSpace(request.Guidelines) ? null : request.Guidelines.Trim(),
            Category = request.Category.Trim().ToLowerInvariant(),
            CompetencyTier = request.CompetencyTier.Trim(),
            Scope = request.Scope.Trim().ToLowerInvariant(),
            Domains = request.Domains.Where(d => !string.IsNullOrWhiteSpace(d)).Select(d => d.Trim()).Distinct().ToList(),
            Environments = request.Environments.Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).Distinct().ToList(),
            ProgrammeCourseId = resolvedProgrammeCourseId,
            LinkedCourseLabel = string.IsNullOrWhiteSpace(request.LinkedCourseLabel) ? null : request.LinkedCourseLabel.Trim(),
            Status = request.Status.Trim().ToLowerInvariant(),
            StartAtUtc = request.StartAtUtc == default ? DateTime.UtcNow : DateTime.SpecifyKind(request.StartAtUtc, DateTimeKind.Utc),
            EndAtUtc = request.EndAtUtc.HasValue ? DateTime.SpecifyKind(request.EndAtUtc.Value, DateTimeKind.Utc) : null,
            FlexibleStartWindow = request.FlexibleStartWindow,
            DurationMinutes = request.DurationMinutes,
            SessionType = request.SessionType.Trim(),
            GracePeriodEnabled = request.GracePeriodEnabled,
            Languages = request.Languages.Where(l => !string.IsNullOrWhiteSpace(l)).Select(l => l.Trim().ToLowerInvariant()).Distinct().ToList(),
            FullScreenEnforcement = request.FullScreenEnforcement,
            TabSwitchMonitor = request.TabSwitchMonitor,
            TabSwitchLimit = request.TabSwitchMonitor ? Math.Max(1, request.TabSwitchLimit) : 0,
            AiPlagiarismScan = request.AiPlagiarismScan,
            ClipboardLock = request.ClipboardLock,
            PartialCreditEvaluation = request.PartialCreditEvaluation,
            ScoringStyle = request.ScoringStyle.Trim().ToLowerInvariant(),
            ScoringModel = request.ScoringModel.Trim().ToLowerInvariant(),
            RealTimeLeaderboard = request.RealTimeLeaderboard,
            FreezeLeaderboardMinutes = Math.Max(0, request.FreezeLeaderboardMinutes),
            AnonymousHandles = request.AnonymousHandles,
            AutoIssueCertificate = request.AutoIssueCertificate,
            CompletionBenchmark = Math.Clamp(request.CompletionBenchmark, 0, 100),
            VirtualReplay = request.VirtualReplay,
        };

        for (var i = 0; i < request.Problems.Count; i++)
        {
            var p = request.Problems[i];
            contest.Problems.Add(new InstituteContestProblem
            {
                Id = Guid.NewGuid(),
                ContestId = contest.Id,
                Code = p.Code.Trim().ToUpperInvariant(),
                Title = p.Title.Trim(),
                Difficulty = p.Difficulty.Trim(),
                Points = p.Points,
                TestCasesCount = p.TestCasesCount,
                HiddenCasesCount = p.HiddenCasesCount,
                Tags = (p.Tags ?? new List<string>()).Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct().ToList(),
                DisplayOrder = i + 1,
            });
        }

        foreach (var cohort in cohortEntities)
        {
            contest.Cohorts.Add(new InstituteContestCohort
            {
                Id = Guid.NewGuid(),
                ContestId = contest.Id,
                CohortId = cohort.Id,
                CohortNameSnapshot = cohort.Name,
            });
        }

        // Atomic save of contest, problems, and cohort links in a single SaveChangesAsync.
        await _contests.AddAsync(contest, cancellationToken);
        await _contests.SaveChangesAsync(cancellationToken);

        var cohortCounts = distinctCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == universityId && l.CohortId.HasValue && distinctCohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        return InstituteContestMapper.ToDto(contest, cohortCounts);
    }
}
