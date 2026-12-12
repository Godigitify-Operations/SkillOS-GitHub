using ErrorOr;
using Ganss.Xss;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.LearnerCourses;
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

        return overview;
    }
}
