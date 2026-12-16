using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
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
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly ICohortRepository _cohorts;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ILearnerRepository _learners;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public CreateInstituteContestHandler(
        IInstituteContestRepository contests,
        IUniversityRepository universities,
        IUserRepository users,
        ICohortRepository cohorts,
        IProgrammeCourseRepository programmeCourses,
        ILearnerRepository learners,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _universities = universities;
        _users = users;
        _cohorts = cohorts;
        _programmeCourses = programmeCourses;
        _learners = learners;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestDto>> Handle(
        CreateInstituteContestCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteContestTenantHelper.ResolveTenantContextAsync(
            _userContext,
            _users,
            _userRoles,
            _localizer,
            cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        Guid? targetUniversityId = tenant.IsSuperAdmin ? request.UniversityId : tenant.UniversityId;
        if (tenant.IsSuperAdmin && targetUniversityId.HasValue)
        {
            var universityExists = targetUniversityId.Value != Guid.Empty && await _universities.ExistsAsync(
                u => u.Id == targetUniversityId.Value && !u.IsDeleted && u.IsActive,
                cancellationToken);
            if (!universityExists)
            {
                return Error.NotFound(
                    ErrorCodes.Institute.NotFound,
                    _localizer[ErrorCodes.Institute.NotFound]);
            }
        }

        var scope = request.Scope.Trim().ToLowerInvariant();
        if (!targetUniversityId.HasValue && scope != "public")
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidScope,
                _localizer[ErrorCodes.Contest.InvalidScope]);
        }

        var slug = request.Slug.Trim().ToLowerInvariant();
        var code = request.Code.Trim().ToUpperInvariant();

        var slugExists = await _contests.ExistsAsync(
            c => !c.IsDeleted
              && (targetUniversityId.HasValue ? c.UniversityId == targetUniversityId.Value : c.UniversityId == null)
              && c.Slug == slug,
            cancellationToken);

        if (slugExists)
        {
            return Error.Conflict(
                ErrorCodes.Contest.SlugAlreadyExists,
                _localizer[ErrorCodes.Contest.SlugAlreadyExists, slug]);
        }

        var codeExists = await _contests.ExistsAsync(
            c => !c.IsDeleted
              && (targetUniversityId.HasValue ? c.UniversityId == targetUniversityId.Value : c.UniversityId == null)
              && c.Code == code,
            cancellationToken);

        if (codeExists)
        {
            return Error.Conflict(
                ErrorCodes.Contest.CodeAlreadyExists,
                _localizer[ErrorCodes.Contest.CodeAlreadyExists, code]);
        }

        // Validate referenced cohorts belong to the target university (global contests have no cohorts).
        var distinctCohortIds = targetUniversityId.HasValue
            ? request.CohortIds.Where(id => id != Guid.Empty).Distinct().ToList()
            : new List<Guid>();
        var cohortEntities = distinctCohortIds.Count == 0
            ? new List<SkillOS.Domain.Universities.Cohort>()
            : await _cohorts.Get()
                .AsNoTracking()
                .Where(c => c.UniversityId == targetUniversityId!.Value && !c.IsDeleted && distinctCohortIds.Contains(c.Id))
                .ToListAsync(cancellationToken);

        if (cohortEntities.Count != distinctCohortIds.Count)
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidCohorts,
                _localizer[ErrorCodes.Contest.InvalidCohorts]);
        }

        // Validate optional ProgrammeCourseId belongs to the target university (when scoped to an institute).
        Guid? resolvedProgrammeCourseId = null;
        if (request.ProgrammeCourseId.HasValue && targetUniversityId.HasValue)
        {
            var matchedById = await _programmeCourses.Get()
                .AsNoTracking()
                .Where(
                    pc => !pc.IsDeleted
                       && pc.Programme != null
                       && pc.Programme.UniversityId == targetUniversityId.Value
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
                           && pc.Programme.UniversityId == targetUniversityId.Value
                           && pc.CourseId == request.ProgrammeCourseId.Value)
                    .Select(pc => new { pc.Id })
                    .Take(2)
                    .ToListAsync(cancellationToken);

                if (matchedByCourseId.Count == 0)
                {
                    return Error.Validation(
                        ErrorCodes.Contest.InvalidCourse,
                        _localizer[ErrorCodes.Contest.InvalidCourse]);
                }

                if (matchedByCourseId.Count > 1)
                {
                    return Error.Validation(
                        ErrorCodes.Contest.AmbiguousCourse,
                        _localizer[ErrorCodes.Contest.AmbiguousCourse]);
                }

                resolvedProgrammeCourseId = matchedByCourseId[0].Id;
            }
        }

        var problems = request.Problems ?? [];
        var domains = request.Domains ?? [];
        var environments = request.Environments ?? [];
        var languages = request.Languages ?? [];

        var duplicateProblemCode = problems
            .GroupBy(p => p.Code.Trim().ToUpperInvariant())
            .Any(g => g.Count() > 1);
        if (duplicateProblemCode)
        {
            return Error.Validation(
                ErrorCodes.Contest.DuplicateProblemCode,
                _localizer[ErrorCodes.Contest.DuplicateProblemCode]);
        }

        var contest = new InstituteContest
        {
            Id = Guid.NewGuid(),
            UniversityId = targetUniversityId,
            Slug = slug,
            Code = code,
            Title = request.Title.Trim(),
            Subtitle = string.IsNullOrWhiteSpace(request.Subtitle) ? null : request.Subtitle.Trim(),
            SeriesName = string.IsNullOrWhiteSpace(request.SeriesName) ? null : request.SeriesName.Trim(),
            Guidelines = string.IsNullOrWhiteSpace(request.Guidelines) ? null : request.Guidelines.Trim(),
            Category = request.Category.Trim().ToLowerInvariant(),
            CompetencyTier = request.CompetencyTier.Trim(),
            Scope = request.Scope.Trim().ToLowerInvariant(),
            Domains = domains.Where(d => !string.IsNullOrWhiteSpace(d)).Select(d => d.Trim()).Distinct().ToList(),
            Environments = environments.Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).Distinct().ToList(),
            ProgrammeCourseId = resolvedProgrammeCourseId,
            LinkedCourseLabel = string.IsNullOrWhiteSpace(request.LinkedCourseLabel) ? null : request.LinkedCourseLabel.Trim(),
            Status = request.Status.Trim().ToLowerInvariant(),
            StartAtUtc = request.StartAtUtc == default ? DateTime.UtcNow : ContestStatusRules.NormalizeUtc(request.StartAtUtc),
            EndAtUtc = request.EndAtUtc.HasValue ? ContestStatusRules.NormalizeUtc(request.EndAtUtc.Value) : null,
            FlexibleStartWindow = request.FlexibleStartWindow,
            DurationMinutes = request.DurationMinutes,
            SessionType = request.SessionType.Trim(),
            GracePeriodEnabled = request.GracePeriodEnabled,
            Languages = languages.Where(l => !string.IsNullOrWhiteSpace(l)).Select(l => l.Trim().ToLowerInvariant()).Distinct().ToList(),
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

        for (var i = 0; i < problems.Count; i++)
        {
            var p = problems[i];
            var testCases = (p.TestCases ?? new List<CreateContestProblemTestCaseItem>())
                .Where(tc => !string.IsNullOrWhiteSpace(tc.Title))
                .ToList();

            var problemEntity = new InstituteContestProblem
            {
                Id = Guid.NewGuid(),
                ContestId = contest.Id,
                Code = p.Code.Trim().ToUpperInvariant(),
                Title = p.Title.Trim(),
                Description = string.IsNullOrWhiteSpace(p.Description) ? null : p.Description.Trim(),
                Difficulty = p.Difficulty.Trim(),
                Points = p.Points,
                TestCasesCount = testCases.Count > 0 ? testCases.Count : p.TestCasesCount,
                HiddenCasesCount = testCases.Count > 0 ? testCases.Count(tc => tc.IsHidden) : p.HiddenCasesCount,
                Tags = (p.Tags ?? new List<string>()).Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct().ToList(),
                DisplayOrder = i + 1,
                SetupSql = string.IsNullOrWhiteSpace(p.SetupSql) ? null : p.SetupSql,
                RunnerTemplateOverrides = p.RunnerTemplateOverrides,
                FunctionSignature = ContestStarterTemplates.MapFunctionSignature(p.FunctionSignature),
            };

            for (var j = 0; j < testCases.Count; j++)
            {
                var tc = testCases[j];
                problemEntity.TestCases.Add(new InstituteContestProblemTestCase
                {
                    Id = Guid.NewGuid(),
                    ProblemId = problemEntity.Id,
                    Title = tc.Title.Trim(),
                    Input = tc.Input,
                    ExpectedOutput = tc.ExpectedOutput,
                    IsHidden = tc.IsHidden,
                    PointsWeight = Math.Max(0, tc.PointsWeight),
                    OrderIndex = j + 1,
                });
            }

            contest.Problems.Add(problemEntity);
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

        // Atomic save of contest, problems, and cohort links via AddAsync (which calls SaveChangesAsync).
        await _contests.AddAsync(contest, cancellationToken);

        var cohortCounts = distinctCohortIds.Count == 0 || !targetUniversityId.HasValue
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == targetUniversityId.Value && l.CohortId.HasValue && distinctCohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        return InstituteContestMapper.ToDto(contest, cohortCounts);
    }
}
