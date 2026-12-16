using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Commands.CreateInstituteContest;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContest;

public sealed class UpdateInstituteContestHandler
    : IRequestHandler<UpdateInstituteContestCommand, ErrorOr<InstituteContestDto>>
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

    public UpdateInstituteContestHandler(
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
        UpdateInstituteContestCommand request,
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

        var contestResult = await InstituteContestTenantHelper.ResolveAdminContestAsync(
            _contests.Get()
                .AsTracking()
                .AsSplitQuery()
                .Include(c => c.Problems)
                    .ThenInclude(p => p.TestCases)
                .Include(c => c.Cohorts),
            tenant,
            request.Slug,
            request.ContestId,
            _localizer,
            cancellationToken);

        if (contestResult.IsError)
        {
            return contestResult.Errors;
        }

        var contest = contestResult.Value;
        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, DateTime.UtcNow);
        if (effectiveStatus is "live" or "ended")
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidStatusTransition,
                "Only draft or upcoming contests can be edited.");
        }

        var targetStatus = request.Status.Trim().ToLowerInvariant();
        if (!string.Equals(targetStatus, contest.Status, StringComparison.OrdinalIgnoreCase)
            && !ContestStatusRules.CanTransition(effectiveStatus, targetStatus))
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidStatusTransition,
                _localizer[ErrorCodes.Contest.InvalidStatusTransition, effectiveStatus, targetStatus]);
        }

        Guid? targetUniversityId = tenant.IsSuperAdmin
            ? (request.UniversityId ?? contest.UniversityId)
            : tenant.UniversityId;

        if (tenant.IsSuperAdmin && targetUniversityId.HasValue && targetUniversityId != contest.UniversityId)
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
        var duplicateProblemCode = problems
            .GroupBy(p => p.Code.Trim().ToUpperInvariant())
            .Any(g => g.Count() > 1);
        if (duplicateProblemCode)
        {
            return Error.Validation(
                ErrorCodes.Contest.DuplicateProblemCode,
                _localizer[ErrorCodes.Contest.DuplicateProblemCode]);
        }

        contest.UniversityId = targetUniversityId;
        contest.Title = request.Title.Trim();
        contest.Subtitle = string.IsNullOrWhiteSpace(request.Subtitle) ? null : request.Subtitle.Trim();
        contest.SeriesName = string.IsNullOrWhiteSpace(request.SeriesName) ? null : request.SeriesName.Trim();
        contest.Guidelines = string.IsNullOrWhiteSpace(request.Guidelines) ? null : request.Guidelines.Trim();
        contest.Category = request.Category.Trim().ToLowerInvariant();
        contest.CompetencyTier = request.CompetencyTier.Trim();
        contest.Scope = scope;
        contest.Domains = (request.Domains ?? []).Where(d => !string.IsNullOrWhiteSpace(d)).Select(d => d.Trim()).Distinct().ToList();
        contest.Environments = (request.Environments ?? []).Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).Distinct().ToList();
        contest.ProgrammeCourseId = resolvedProgrammeCourseId;
        contest.LinkedCourseLabel = string.IsNullOrWhiteSpace(request.LinkedCourseLabel) ? null : request.LinkedCourseLabel.Trim();
        contest.Status = targetStatus;
        contest.StartAtUtc = request.StartAtUtc == default ? contest.StartAtUtc : ContestStatusRules.NormalizeUtc(request.StartAtUtc);
        if (targetStatus == "live" && contest.StartAtUtc > DateTime.UtcNow)
        {
            contest.StartAtUtc = DateTime.UtcNow;
        }
        contest.EndAtUtc = request.EndAtUtc.HasValue ? ContestStatusRules.NormalizeUtc(request.EndAtUtc.Value) : null;
        contest.FlexibleStartWindow = request.FlexibleStartWindow;
        contest.DurationMinutes = request.DurationMinutes;
        contest.SessionType = request.SessionType.Trim();
        contest.GracePeriodEnabled = request.GracePeriodEnabled;
        contest.Languages = (request.Languages ?? []).Where(l => !string.IsNullOrWhiteSpace(l)).Select(l => l.Trim().ToLowerInvariant()).Distinct().ToList();
        contest.FullScreenEnforcement = request.FullScreenEnforcement;
        contest.TabSwitchMonitor = request.TabSwitchMonitor;
        contest.TabSwitchLimit = request.TabSwitchMonitor ? Math.Max(1, request.TabSwitchLimit) : 0;
        contest.AiPlagiarismScan = request.AiPlagiarismScan;
        contest.ClipboardLock = request.ClipboardLock;
        contest.PartialCreditEvaluation = request.PartialCreditEvaluation;
        contest.ScoringStyle = request.ScoringStyle.Trim().ToLowerInvariant();
        contest.ScoringModel = request.ScoringModel.Trim().ToLowerInvariant();
        contest.RealTimeLeaderboard = request.RealTimeLeaderboard;
        contest.FreezeLeaderboardMinutes = Math.Max(0, request.FreezeLeaderboardMinutes);
        contest.AnonymousHandles = request.AnonymousHandles;
        contest.AutoIssueCertificate = request.AutoIssueCertificate;
        contest.CompletionBenchmark = Math.Clamp(request.CompletionBenchmark, 0, 100);
        contest.VirtualReplay = request.VirtualReplay;

        // Sync cohort links
        var cohortLookup = cohortEntities.ToDictionary(c => c.Id);
        foreach (var existingCohort in contest.Cohorts.Where(cc => !cc.IsDeleted))
        {
            if (!cohortLookup.ContainsKey(existingCohort.CohortId))
            {
                existingCohort.IsDeleted = true;
            }
            else
            {
                existingCohort.CohortNameSnapshot = cohortLookup[existingCohort.CohortId].Name;
            }
        }

        var activeCohortIds = contest.Cohorts
            .Where(cc => !cc.IsDeleted)
            .Select(cc => cc.CohortId)
            .ToHashSet();

        foreach (var cohort in cohortEntities)
        {
            if (!activeCohortIds.Contains(cohort.Id))
            {
                contest.Cohorts.Add(new InstituteContestCohort
                {
                    ContestId = contest.Id,
                    CohortId = cohort.Id,
                    CohortNameSnapshot = cohort.Name,
                });
            }
        }

        // Sync problems in place by Code so existing submission ProblemId references remain valid
        var existingProblemsByCode = contest.Problems
            .Where(p => !p.IsDeleted)
            .ToDictionary(p => p.Code.Trim().ToUpperInvariant());

        var incomingCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (var i = 0; i < problems.Count; i++)
        {
            var p = problems[i];
            var normalizedCode = p.Code.Trim().ToUpperInvariant();
            incomingCodes.Add(normalizedCode);

            var testCases = (p.TestCases ?? new List<CreateContestProblemTestCaseItem>())
                .Where(tc => !string.IsNullOrWhiteSpace(tc.Title))
                .ToList();

            if (existingProblemsByCode.TryGetValue(normalizedCode, out var existingProblem))
            {
                existingProblem.Title = p.Title.Trim();
                existingProblem.Description = string.IsNullOrWhiteSpace(p.Description) ? null : p.Description.Trim();
                existingProblem.Difficulty = p.Difficulty.Trim();
                existingProblem.Points = p.Points;
                existingProblem.TestCasesCount = testCases.Count > 0 ? testCases.Count : p.TestCasesCount;
                existingProblem.HiddenCasesCount = testCases.Count > 0 ? testCases.Count(tc => tc.IsHidden) : p.HiddenCasesCount;
                existingProblem.Tags = (p.Tags ?? new List<string>()).Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct().ToList();
                existingProblem.DisplayOrder = i + 1;
                existingProblem.SetupSql = string.IsNullOrWhiteSpace(p.SetupSql) ? null : p.SetupSql;
                existingProblem.RunnerTemplateOverrides = p.RunnerTemplateOverrides;
                existingProblem.FunctionSignature = ContestStarterTemplates.MapFunctionSignature(p.FunctionSignature);

                foreach (var oldTc in existingProblem.TestCases.Where(tc => !tc.IsDeleted))
                {
                    oldTc.IsDeleted = true;
                }

                for (var j = 0; j < testCases.Count; j++)
                {
                    var tc = testCases[j];
                    existingProblem.TestCases.Add(new InstituteContestProblemTestCase
                    {
                        ProblemId = existingProblem.Id,
                        Title = tc.Title.Trim(),
                        Input = tc.Input,
                        ExpectedOutput = tc.ExpectedOutput,
                        IsHidden = tc.IsHidden,
                        PointsWeight = Math.Max(0, tc.PointsWeight),
                        OrderIndex = j + 1,
                    });
                }
            }
            else
            {
                var problemEntity = new InstituteContestProblem
                {
                    ContestId = contest.Id,
                    Code = normalizedCode,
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
        }

        foreach (var existingProblem in contest.Problems.Where(p => !p.IsDeleted))
        {
            if (!incomingCodes.Contains(existingProblem.Code))
            {
                existingProblem.IsDeleted = true;
            }
        }

        if (targetStatus == "live" && contest.Problems.All(p => p.IsDeleted))
        {
            return Error.Validation(
                ErrorCodes.Contest.ProblemsRequiredForLive,
                _localizer[ErrorCodes.Contest.ProblemsRequiredForLive]);
        }

        if (targetStatus is "upcoming" or "live"
            && contest.Problems.Any(p => !p.IsDeleted && p.TestCases.All(tc => tc.IsDeleted)))
        {
            return Error.Validation(
                ErrorCodes.Contest.TestCasesRequiredForLive,
                _localizer[ErrorCodes.Contest.TestCasesRequiredForLive]);
        }

        await _contests.SaveChangesAsync(cancellationToken);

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
