using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestMonitor;

public sealed class GetInstituteContestMonitorHandler
    : IRequestHandler<GetInstituteContestMonitorQuery, ErrorOr<ContestMonitorDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetInstituteContestMonitorHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestMonitorDto>> Handle(
        GetInstituteContestMonitorQuery request,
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
                .AsNoTracking()
                .AsSplitQuery()
                .Include(c => c.Problems)
                .Include(c => c.Cohorts)
                .Include(c => c.Participants)
                .Include(c => c.IntegrityAlerts)
                .Include(c => c.Announcements),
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
        var batchScope = await _instructorBatchScope.ResolveAsync(contest.UniversityId ?? tenant.UniversityId, cancellationToken);
        if (!InstituteContestTenantHelper.IsContestVisibleToBatchScope(contest, batchScope))
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        var batchLearnerUserIds = batchScope.AssignedLearnerUserIds;

        if (batchScope.IsBatchScoped)
        {
            var allowedUserIds = batchLearnerUserIds.ToHashSet();
            contest.Participants = contest.Participants
                .Where(p => allowedUserIds.Contains(p.UserId))
                .ToList();
            var allowedParticipantIds = contest.Participants.Select(p => p.Id).ToHashSet();
            contest.IntegrityAlerts = contest.IntegrityAlerts
                .Where(a => allowedParticipantIds.Contains(a.ParticipantId))
                .ToList();
        }

        var cohortIds = contest.Cohorts
            .Where(cc => !cc.IsDeleted && (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(cc.CohortId)))
            .Select(cc => cc.CohortId)
            .Distinct()
            .ToList();

        var cohortCounts = cohortIds.Count == 0 || !contest.UniversityId.HasValue
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == contest.UniversityId.Value && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
        var isGlobal = !contest.UniversityId.HasValue;
        var totalInstituteLearners = batchScope.IsBatchScoped
            ? (contest.Cohorts.Any(cc => !cc.IsDeleted) || isPublic || isGlobal
                ? (int?)null
                : batchLearnerUserIds.Count)
            : await InstituteContestTenantHelper.CountEligibleLearnersAsync(
                _learners,
                _userRoles,
                contest,
                cohortIds.Count,
                cancellationToken);

        var recentSubmissions = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && !s.IsDeleted && (!batchScope.IsBatchScoped || batchLearnerUserIds.Contains(s.UserId)))
            .OrderByDescending(s => s.SubmittedAtUtc)
            .Take(200)
            .Select(s => new
            {
                s.Id,
                s.ParticipantId,
                s.SubmittedAtUtc,
                s.ProblemCodeSnapshot,
                s.ProblemTitleSnapshot,
                s.Language,
                s.Verdict,
                s.Score,
                s.RuntimeMs,
            })
            .ToListAsync(cancellationToken);

        var cellAggregates = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && !s.IsDeleted)
            .GroupBy(s => new { s.ParticipantId, s.ProblemId })
            .Select(g => new
            {
                g.Key.ParticipantId,
                g.Key.ProblemId,
                Attempts = g.Count(),
                BestAcScore = g.Where(s => s.Verdict == "Accepted").Max(s => (int?)s.Score),
                MinAcMinutes = g.Where(s => s.Verdict == "Accepted").Min(s => (int?)s.MinutesElapsed),
                BestPartialScore = g.Where(s => s.Verdict == "Partial").Max(s => (int?)s.Score),
                MinPartialMinutes = g.Where(s => s.Verdict == "Partial").Min(s => (int?)s.MinutesElapsed),
                LatestSubmittedAtUtc = g.Max(s => s.SubmittedAtUtc),
                LatestPendingAtUtc = g.Where(s => s.Verdict == "Pending").Max(s => (DateTime?)s.SubmittedAtUtc),
                LatestTleAtUtc = g.Where(s => s.Verdict == "Time Limit Exceeded").Max(s => (DateTime?)s.SubmittedAtUtc),
            })
            .ToListAsync(cancellationToken);

        var cellLookup = cellAggregates.ToDictionary(x => (x.ParticipantId, x.ProblemId));

        var subTotals = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && !s.IsDeleted)
            .GroupBy(s => s.ProblemId)
            .Select(g => new
            {
                ProblemId = g.Key,
                AttemptsCount = g.Count(),
                SolvedCount = g.Where(s => s.Verdict == "Accepted").Select(s => s.ParticipantId).Distinct().Count(),
                AcceptedCount = g.Count(s => s.Verdict == "Accepted"),
            })
            .ToListAsync(cancellationToken);

        var problemStats = subTotals.ToDictionary(
            x => x.ProblemId,
            x => (x.SolvedCount, x.AttemptsCount));

        var unresolvedAlertParticipantIds = contest.IntegrityAlerts
            .Where(a => !a.IsDeleted && !a.IsResolved)
            .Select(a => a.ParticipantId)
            .ToHashSet();

        var metrics = new ContestAggregateMetrics(
            ActiveCount: contest.Participants.Count(p => !p.IsDeleted),
            CleanParticipantsCount: contest.Participants.Count(p =>
                !p.IsDeleted
                && p.TabSwitches == 0
                && p.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled
                && !unresolvedAlertParticipantIds.Contains(p.Id)),
            SubmissionsCount: subTotals.Sum(x => x.AttemptsCount),
            AcceptedCount: subTotals.Sum(x => x.AcceptedCount),
            FlaggedCount: contest.IntegrityAlerts.Count(a => !a.IsDeleted && !a.IsResolved),
            ProblemStats: problemStats);

        var contestDto = InstituteContestMapper.ToDto(contest, cohortCounts, metrics, totalInstituteLearners);
        var orderedProblems = contest.Problems
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.DisplayOrder)
            .ThenBy(p => p.Code, StringComparer.OrdinalIgnoreCase)
            .ToList();
        var maxScore = orderedProblems.Sum(p => p.Points);

        var usePenaltyTieBreak = !string.Equals(contest.ScoringStyle, "accuracy", StringComparison.OrdinalIgnoreCase);
        var orderedParticipants = contest.Participants
            .Where(p => !p.IsDeleted)
            .OrderByDescending(p => p.TotalScore)
            .ThenBy(p => usePenaltyTieBreak ? p.PenaltySeconds : 0)
            .ThenBy(p => p.JoinedAtUtc)
            .ToList();

        var participantLookup = orderedParticipants.ToDictionary(p => p.Id);

        var leaderboardRows = orderedParticipants
            .Select((participant, index) =>
            {
                var problemCells = orderedProblems.Select(problem =>
                {
                    if (!cellLookup.TryGetValue((participant.Id, problem.Id), out var cell))
                    {
                        return new ContestProblemCellScoreDto(
                            problem.Code,
                            Points: null,
                            MaxPoints: problem.Points,
                            MinutesElapsed: null,
                            Attempts: 0,
                            Verdict: "none");
                    }

                    if (cell.BestAcScore.HasValue)
                    {
                        return new ContestProblemCellScoreDto(
                            problem.Code,
                            Points: cell.BestAcScore,
                            MaxPoints: problem.Points,
                            MinutesElapsed: cell.MinAcMinutes,
                            Attempts: cell.Attempts,
                            Verdict: "ac");
                    }

                    if (cell.BestPartialScore.HasValue)
                    {
                        return new ContestProblemCellScoreDto(
                            problem.Code,
                            Points: cell.BestPartialScore,
                            MaxPoints: problem.Points,
                            MinutesElapsed: cell.MinPartialMinutes,
                            Attempts: cell.Attempts,
                            Verdict: "partial");
                    }

                    var verdictKey = cell.LatestPendingAtUtc == cell.LatestSubmittedAtUtc
                        ? "pending"
                        : cell.LatestTleAtUtc == cell.LatestSubmittedAtUtc
                            ? "tle"
                            : "wa";

                    return new ContestProblemCellScoreDto(
                        problem.Code,
                        Points: null,
                        MaxPoints: problem.Points,
                        MinutesElapsed: null,
                        Attempts: cell.Attempts,
                        Verdict: verdictKey);
                }).ToList();

                var penalty = TimeSpan.FromSeconds(Math.Max(0, participant.PenaltySeconds));
                var penaltyFormatted = $"{(int)penalty.TotalHours:D2}:{penalty.Minutes:D2}:{penalty.Seconds:D2}";

                return new ContestLeaderboardRowDto(
                    participant.Id,
                    Rank: participant.TotalScore > 0 ? index + 1 : 0,
                    StudentName: participant.StudentNameSnapshot,
                    Initials: participant.InitialsSnapshot,
                    RollNumber: participant.RollNumberSnapshot,
                    Section: participant.SectionSnapshot,
                    TotalScore: participant.TotalScore,
                    MaxScore: maxScore,
                    PenaltyTime: penaltyFormatted,
                    ProblemCells: problemCells,
                    TabSwitches: participant.TabSwitches,
                    IntegrityNote: participant.IntegrityNote);
            })
            .ToList();

        var submissions = recentSubmissions
            .Select(s =>
            {
                participantLookup.TryGetValue(s.ParticipantId, out var participant);
                return new ContestSubmissionRowDto(
                    s.Id,
                    SubmittedAt: s.SubmittedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
                    StudentName: participant?.StudentNameSnapshot ?? "Learner",
                    RollNumber: participant?.RollNumberSnapshot ?? "—",
                    ProblemCode: s.ProblemCodeSnapshot,
                    ProblemTitle: s.ProblemTitleSnapshot,
                    Language: s.Language,
                    Verdict: s.Verdict,
                    Score: s.Score,
                    RuntimeMs: s.RuntimeMs,
                    SourceCode: null);
            })
            .ToList();

        var alerts = contest.IntegrityAlerts
            .Where(a => !a.IsDeleted)
            .OrderBy(a => a.IsResolved)
            .ThenByDescending(a => a.DetectedAtUtc)
            .Take(200)
            .Select(a => new ContestIntegrityAlertDto(
                a.Id,
                DetectedAt: a.DetectedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
                StudentName: a.StudentNameSnapshot,
                RollNumber: a.RollNumberSnapshot,
                Severity: a.Severity,
                Signal: a.Signal,
                Detail: a.Detail,
                Resolved: a.IsResolved))
            .ToList();

        var cancelledParticipants = orderedParticipants
            .Where(p => p.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
            .Select(participant =>
            {
                var participantAlerts = contest.IntegrityAlerts
                    .Where(a => !a.IsDeleted && a.ParticipantId == participant.Id)
                    .ToList();
                var reasonText = participant.CancellationReason ?? participant.IntegrityNote;
                var cancellationAlert = participantAlerts
                    .OrderByDescending(a => a.DetectedAtUtc)
                    .FirstOrDefault();
                var hasPendingDecision = participantAlerts.Any(a => !a.IsResolved);

                return new ContestCancelledParticipantDto(
                    participant.Id,
                    cancellationAlert?.Id,
                    participant.StudentNameSnapshot,
                    participant.RollNumberSnapshot,
                    reasonText,
                    cancellationAlert?.DetectedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture) ?? "—",
                    hasPendingDecision ? "pending" : "rejected");
            })
            .ToList();

        var announcements = contest.Announcements
            .Where(a => !a.IsDeleted)
            .OrderByDescending(a => a.SentAtUtc)
            .Take(50)
            .Select(a => new ContestAnnouncementDto(
                a.Id,
                Message: a.Message,
                SentAt: a.SentAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture)))
            .ToList();

        var checkedInUserIds = orderedParticipants.Select(p => p.UserId).ToHashSet();

        var enrolledStudents = new List<ContestEnrolledStudentDto>();
        if (isPublic || isGlobal)
        {
            foreach (var p in orderedParticipants)
            {
                enrolledStudents.Add(new ContestEnrolledStudentDto(
                    p.Id,
                    FullName: p.StudentNameSnapshot,
                    Email: isGlobal ? "Global Participant" : "External Participant",
                    RollNumber: p.RollNumberSnapshot,
                    CohortName: p.SectionSnapshot,
                    Status: "Active",
                    HasCheckedIn: true));
            }
        }
        else
        {
            var enrolledLearnersQuery = _learners.Get()
                .AsNoTracking()
                .Include(l => l.User)
                .Include(l => l.Cohort)
                .Where(l => !l.IsDeleted && l.UniversityId == contest.UniversityId!.Value);

            var invitationsQuery = _invitations.Get()
                .AsNoTracking()
                .Include(si => si.Cohort)
                .Where(si => !si.IsDeleted && si.UniversityId == contest.UniversityId!.Value);

            if (cohortIds.Count > 0)
            {
                enrolledLearnersQuery = enrolledLearnersQuery.Where(
                    l => l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value));
                invitationsQuery = invitationsQuery.Where(
                    si => si.CohortId.HasValue && cohortIds.Contains(si.CohortId.Value));
            }

            var enrolledLearners = await enrolledLearnersQuery.ToListAsync(cancellationToken);
            var pendingInvitations = await invitationsQuery.ToListAsync(cancellationToken);

            var enrolledEmails = new HashSet<string>(
                enrolledLearners
                    .Select(l => l.User?.Email?.Trim().ToLowerInvariant())
                    .Where(e => !string.IsNullOrEmpty(e))!,
                StringComparer.OrdinalIgnoreCase);

            foreach (var l in enrolledLearners)
            {
                var email = l.User?.Email ?? "—";
                var matchingInvite = pendingInvitations.FirstOrDefault(
                    i => string.Equals(i.Email, email, StringComparison.OrdinalIgnoreCase));
                var fullName = !string.IsNullOrWhiteSpace(l.FullName)
                    ? l.FullName
                    : (!string.IsNullOrWhiteSpace(matchingInvite?.FullName) ? matchingInvite.FullName : email);
                enrolledStudents.Add(new ContestEnrolledStudentDto(
                    l.Id,
                    FullName: fullName,
                    Email: email,
                    RollNumber: matchingInvite?.RollNumber ?? "—",
                    CohortName: l.Cohort?.Name ?? matchingInvite?.BatchName ?? "Unassigned",
                    Status: "Active",
                    HasCheckedIn: checkedInUserIds.Contains(l.UserId)));
            }

            foreach (var inv in pendingInvitations)
            {
                if (enrolledEmails.Contains(inv.Email.Trim())) continue;
                enrolledStudents.Add(new ContestEnrolledStudentDto(
                    inv.Id,
                    FullName: !string.IsNullOrWhiteSpace(inv.FullName) ? inv.FullName : inv.Email,
                    Email: inv.Email,
                    RollNumber: inv.RollNumber ?? "—",
                    CohortName: inv.Cohort?.Name ?? "Unassigned",
                    Status: inv.Status.ToString(),
                    HasCheckedIn: false));
            }
        }

        enrolledStudents = enrolledStudents
            .OrderByDescending(s => s.HasCheckedIn)
            .ThenBy(s => s.FullName, StringComparer.OrdinalIgnoreCase)
            .ToList();

        return new ContestMonitorDto(
            contestDto,
            leaderboardRows,
            submissions,
            alerts,
            announcements,
            enrolledStudents,
            cancelledParticipants);
    }
}
