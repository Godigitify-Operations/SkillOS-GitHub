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
    LearnerCourseAccessService access)
    : IRequestHandler<GetLearnerSubmissions, ErrorOr<SubmissionsOverviewDto>>
{
    public async Task<ErrorOr<SubmissionsOverviewDto>> Handle(GetLearnerSubmissions request, CancellationToken ct)
    {
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;

        var mappings = await access.Courses(context.Value)
            .Include(x => x.Course!).ThenInclude(x => x.Instructor)
            .OrderBy(x => x.DisplayOrder).ThenBy(x => x.CourseCode)
            .ToListAsync(ct);

        var overview = new SubmissionsOverviewDto
        {
            TermLabel = $"Semester {context.Value.Semester}",
        };

        if (mappings.Count == 0)
            return overview;

        var mappingIds = mappings.Select(x => x.Id).ToArray();
        var courseIds = mappings.Select(x => x.CourseId!.Value).Distinct().ToArray();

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

        var submissions = await submissionsRepo.Get()
            .Include(x => x.Attempts.Where(a => a.IsActive))
            .Where(x => x.LearnerId == context.Value.LearnerId && x.ProgrammeCourseId.HasValue && mappingIds.Contains(x.ProgrammeCourseId.Value) && x.IsActive)
            .ToListAsync(ct);

        var labSubMap = submissions
            .Where(x => x.CourseLabId.HasValue)
            .ToDictionary(x => (x.ProgrammeCourseId!.Value, x.CourseLabId!.Value));
        var asgSubMap = submissions
            .Where(x => x.CourseAssignmentId.HasValue)
            .ToDictionary(x => (x.ProgrammeCourseId!.Value, x.CourseAssignmentId!.Value));

        var sanitizer = new HtmlSanitizer();
        var now = DateTime.UtcNow;

        for (var i = 0; i < mappings.Count; i++)
        {
            var mapping = mappings[i];
            var course = mapping.Course!;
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
                labSubMap.TryGetValue((mapping.Id, lab.Id), out var sub);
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
                asgSubMap.TryGetValue((mapping.Id, asg.Id), out var sub);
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
                Code = mapping.CourseCode,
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
