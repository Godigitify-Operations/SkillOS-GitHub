using ErrorOr;
using Ganss.Xss;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.LearnerSubmissions.Queries;

public sealed class GetLearnerSubmissionsHandler(
    ICourseCurriculumModuleRepository modulesRepo,
    ICourseCurriculumLectureRepository lecturesRepo,
    ICourseLabRepository labsRepo,
    ILabTestCaseRepository labTestCasesRepo,
    ICourseAssignmentRepository assignmentsRepo,
    ILearnerSubmissionRepository submissionsRepo,
    ILearnerCourseEnrollmentRepository enrollmentsRepo,
    IInstituteContestRepository contestsRepo,
    IInstituteContestParticipantRepository contestParticipantsRepo,
    UserContext user,
    LearnerCourseAccessService access)
    : IRequestHandler<GetLearnerSubmissions, ErrorOr<SubmissionsOverviewDto>>
{
    public async Task<ErrorOr<SubmissionsOverviewDto>> Handle(GetLearnerSubmissions request, CancellationToken ct)
    {
        var learnerResult = await access.ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learnerId = learnerResult.Value.Id;

        var academic = await access.ResolveAcademicContextAsync(learnerResult.Value, ct);
        var mappings = !academic.IsError
            ? await access.Courses(academic.Value)
                .Include(x => x.Course!).ThenInclude(x => x.Instructor)
                .OrderBy(x => x.DisplayOrder).ThenBy(x => x.CourseCode)
                .ToListAsync(ct)
            : [];

        var mappedCourseIds = mappings
            .Where(x => x.CourseId.HasValue)
            .Select(x => x.CourseId!.Value)
            .ToHashSet();

        var selfEnrollments = await enrollmentsRepo.Get()
            .Include(x => x.Course!).ThenInclude(x => x.Instructor)
            .Where(x => x.LearnerId == learnerId && x.IsActive &&
                x.Course != null && x.Course.IsActive && x.Course.IsPublished)
            .OrderByDescending(x => x.EnrolledAt)
            .ToListAsync(ct);

        var courseEntries = mappings
            .Where(m => m.CourseId.HasValue && m.Course != null)
            .Select(m => (Course: m.Course!, ProgrammeCourseId: (Guid?)m.Id, Code: m.CourseCode))
            .ToList();

        foreach (var enrollment in selfEnrollments)
        {
            if (enrollment.Course != null && mappedCourseIds.Add(enrollment.CourseId))
            {
                courseEntries.Add((enrollment.Course, null, string.Empty));
            }
        }

        var overview = new SubmissionsOverviewDto
        {
            TermLabel = !academic.IsError ? $"Semester {academic.Value.Semester}" : "Enrolled Courses",
        };

        if (courseEntries.Count == 0)
            await AppendContestSubmissionsAsync(overview, ct);
        if (courseEntries.Count == 0)
            return overview;

        var courseIds = courseEntries.Select(x => x.Course.Id).Distinct().ToArray();

        var modules = await modulesRepo.Get()
            .Where(x => courseIds.Contains(x.CourseId) && x.IsActive)
            .OrderBy(x => x.OrderIndex).ThenBy(x => x.Id)
            .ToListAsync(ct);

        var moduleIds = modules.Select(x => x.Id).ToArray();
        var activeLectureIds = await lecturesRepo.Get()
            .Where(x => moduleIds.Contains(x.ModuleId) && x.IsActive)
            .Select(x => x.Id)
            .ToListAsync(ct);
        var lectureSet = activeLectureIds.ToHashSet();

        var labs = await labsRepo.Get()
            .Where(x => moduleIds.Contains(x.ModuleId) && x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                (!x.LectureId.HasValue || lectureSet.Contains(x.LectureId.Value)))
            .OrderBy(x => x.OrderIndex).ThenBy(x => x.Id)
            .ToListAsync(ct);

        var labIds = labs.Select(x => x.Id).ToArray();
        var labTestCounts = await labTestCasesRepo.Get()
            .Where(x => labIds.Contains(x.LabId) && x.IsActive)
            .GroupBy(x => x.LabId)
            .Select(g => new { LabId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.LabId, x => x.Count, ct);

        var assignments = await assignmentsRepo.Get()
            .Where(x => moduleIds.Contains(x.ModuleId) && x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                (!x.LectureId.HasValue || lectureSet.Contains(x.LectureId.Value)))
            .OrderBy(x => x.OrderIndex).ThenBy(x => x.Id)
            .ToListAsync(ct);

        var mappingIds = courseEntries
            .Where(x => x.ProgrammeCourseId.HasValue)
            .Select(x => x.ProgrammeCourseId!.Value)
            .ToArray();

        var submissions = await submissionsRepo.Get()
            .Include(x => x.Attempts.Where(a => a.IsActive))
            .Where(x => x.LearnerId == learnerId && x.IsActive &&
                (!x.ProgrammeCourseId.HasValue || mappingIds.Contains(x.ProgrammeCourseId.Value)))
            .ToListAsync(ct);

        var labSubMap = submissions
            .Where(x => x.CourseLabId.HasValue)
            .ToDictionary(x => (x.ProgrammeCourseId, x.CourseLabId!.Value));
        var asgSubMap = submissions
            .Where(x => x.CourseAssignmentId.HasValue)
            .ToDictionary(x => (x.ProgrammeCourseId, x.CourseAssignmentId!.Value));

        var sanitizer = new HtmlSanitizer();
        var now = DateTime.UtcNow;

        for (var i = 0; i < courseEntries.Count; i++)
        {
            var entry = courseEntries[i];
            var course = entry.Course;
            var courseModules = modules.Where(x => x.CourseId == course.Id).ToList();
            var courseModuleIds = courseModules.Select(x => x.Id).ToHashSet();

            var courseLabs = labs.Where(x => courseModuleIds.Contains(x.ModuleId)).ToList();
            var courseAssignments = assignments.Where(x => courseModuleIds.Contains(x.ModuleId)).ToList();

            var courseItems = new List<SubmissionItemDto>();
            var labsPassed = 0;
            var assignmentsDone = 0;
            var gradedPcts = new List<double>();

            foreach (var lab in courseLabs)
            {
                labSubMap.TryGetValue((entry.ProgrammeCourseId, lab.Id), out var sub);
                var latestAttempt = sub?.Attempts.OrderByDescending(a => a.AttemptNumber).FirstOrDefault();
                var testsTotal = labTestCounts.GetValueOrDefault(lab.Id, 0);
                var item = SubmissionMapper.MapLabItem(
                    lab, course.Id, SubmissionMapper.FormatModuleLabel(courseModules, lab.ModuleId),
                    sub, latestAttempt, testsTotal, sanitizer, now);
                courseItems.Add(item);

                if (sub != null && sub.Status == LearnerSubmissionStatus.Graded)
                {
                    if ((sub.Score ?? 0) >= lab.PassPoints) labsPassed++;
                    if (lab.TotalPoints > 0 && sub.Score.HasValue)
                        gradedPcts.Add((double)(sub.Score.Value / lab.TotalPoints * 100m));
                }
            }

            foreach (var asg in courseAssignments)
            {
                asgSubMap.TryGetValue((entry.ProgrammeCourseId, asg.Id), out var sub);
                var item = SubmissionMapper.MapAssignmentItem(
                    asg, course.Id, SubmissionMapper.FormatModuleLabel(courseModules, asg.ModuleId),
                    sub, sanitizer, now);
                courseItems.Add(item);

                if (sub != null && (sub.Status == LearnerSubmissionStatus.Submitted || sub.Status == LearnerSubmissionStatus.Graded))
                    assignmentsDone++;

                if (sub != null && sub.Status == LearnerSubmissionStatus.Graded && asg.TotalPoints > 0 && sub.Score.HasValue)
                    gradedPcts.Add((double)(sub.Score.Value / asg.TotalPoints * 100m));
            }

            var totalWork = courseLabs.Count + courseAssignments.Count;
            var completedWork = courseItems.Count(x => x.Status is "awaiting" or "graded");

            overview.Courses.Add(new SubmissionCourseDto
            {
                Id = course.Id.ToString(),
                Code = entry.Code,
                Name = course.Title,
                Color = SubmissionMapper.PickCourseColor(i),
                Instructor = course.Instructor?.Name ?? "Instructor",
                LabsPassed = labsPassed,
                LabsTotal = courseLabs.Count,
                AssignmentsDone = assignmentsDone,
                AssignmentsTotal = courseAssignments.Count,
                GradedAveragePct = gradedPcts.Count > 0 ? (int)Math.Round(gradedPcts.Average()) : null,
                ProgressPct = totalWork > 0 ? (int)Math.Round(completedWork * 100.0 / totalWork) : 0,
            });

            overview.Items.AddRange(courseItems);
        }

        await AppendContestSubmissionsAsync(overview, ct);

        return overview;
    }

    private async Task AppendContestSubmissionsAsync(SubmissionsOverviewDto overview, CancellationToken ct)
    {
        if (user.UserId == Guid.Empty) return;

        var participations = await contestParticipantsRepo.Get()
            .AsNoTracking()
            .Include(p => p.Contest)
            .Include(p => p.Submissions.Where(s => !s.IsDeleted))
            .Where(p => p.UserId == user.UserId && !p.IsDeleted &&
                p.Contest != null && !p.Contest.IsDeleted)
            .OrderByDescending(p => p.CompletedAtUtc ?? p.LastActiveAtUtc)
            .ToListAsync(ct);

        if (participations.Count == 0) return;

        var now = DateTime.UtcNow;
        var contestIds = participations.Select(p => p.ContestId).Distinct().ToArray();
        var problemTotals = await contestsRepo.Get()
            .AsNoTracking()
            .Where(c => contestIds.Contains(c.Id) && !c.IsDeleted)
            .Select(c => new
            {
                ContestId = c.Id,
                TotalPoints = c.Problems.Where(pr => !pr.IsDeleted).Sum(pr => pr.Points),
                ProblemCount = c.Problems.Count(pr => !pr.IsDeleted),
            })
            .ToDictionaryAsync(x => x.ContestId, ct);

        const string contestsCourseId = "contests";
        var contestPcts = new List<double>();
        var contestItems = new List<SubmissionItemDto>();

        foreach (var p in participations)
        {
            var contest = p.Contest!;
            problemTotals.TryGetValue(contest.Id, out var totals);
            var totalPoints = totals?.TotalPoints ?? 0;
            var problemCount = totals?.ProblemCount ?? 0;
            var activeSubmissions = p.Submissions.Where(s => !s.IsDeleted).ToList();
            var hasSubmissions = activeSubmissions.Count > 0;
            var isCompleted = p.CompletedAtUtc.HasValue || hasSubmissions;
            var latestPerProblem = activeSubmissions
                .GroupBy(s => s.ProblemId)
                .Select(g => g.OrderByDescending(s => s.SubmittedAtUtc).First())
                .ToList();
            var hasPending = latestPerProblem.Any(s => string.Equals(s.Verdict, "Pending", StringComparison.OrdinalIgnoreCase));
            var solvedCount = activeSubmissions
                .Where(s => string.Equals(s.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase))
                .Select(s => s.ProblemId)
                .Distinct()
                .Count();
            var submittedAt = isCompleted
                ? (p.CompletedAtUtc ?? activeSubmissions.Max(s => (DateTime?)s.SubmittedAtUtc) ?? p.LastActiveAtUtc)
                : (DateTime?)null;

            string status;
            if (hasPending)
                status = "awaiting";
            else if (isCompleted)
                status = "graded";
            else if (contest.EndAtUtc.HasValue && contest.EndAtUtc.Value < now)
                status = "overdue";
            else
                status = "todo";

            if (status == "graded" && totalPoints > 0)
                contestPcts.Add(p.TotalScore * 100.0 / totalPoints);

            contestItems.Add(new SubmissionItemDto
            {
                Id = contest.Id.ToString(),
                Code = contest.Code,
                Title = contest.Title,
                CourseId = contestsCourseId,
                Module = string.IsNullOrWhiteSpace(contest.Category) ? "Contest" : contest.Category,
                Kind = "contest",
                Status = status,
                Points = totalPoints,
                Brief = contest.Subtitle,
                DueAt = contest.EndAtUtc,
                SubmittedAt = submittedAt,
                Score = isCompleted ? p.TotalScore : null,
                AttemptsUsed = isCompleted ? 1 : 0,
                MaxAttempts = 1,
                TestsPassed = solvedCount,
                TestsTotal = problemCount,
            });
        }

        var completedCount = contestItems.Count(x => x.Status is "graded" or "awaiting");
        var progressPct = contestItems.Count > 0
            ? (int)Math.Round(completedCount * 100.0 / contestItems.Count)
            : 0;

        overview.Courses.Add(new SubmissionCourseDto
        {
            Id = contestsCourseId,
            Code = "CONTESTS",
            Name = "Contests & Assessments",
            Color = "#3546CA",
            Instructor = "Institute",
            LabsPassed = contestItems.Count(x => x.Status == "graded"),
            LabsTotal = contestItems.Count,
            GradedAveragePct = contestPcts.Count > 0 ? (int)Math.Round(contestPcts.Average()) : null,
            ProgressPct = progressPct,
        });

        overview.Items.AddRange(contestItems);
    }
}
