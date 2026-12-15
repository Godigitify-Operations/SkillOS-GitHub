using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.SkillPassports.Shared;

/// <summary>
/// Evaluates standalone SkillOS course completion and updates the learner's Skill Graph proficiencies.
/// University courses are intentionally excluded and never update the Skill Graph.
/// </summary>
public sealed class SkillGraphCourseCompletionService(
    ICourseDetailRepository courses,
    ICourseCurriculumModuleRepository modules,
    ICourseCurriculumLectureRepository lectures,
    ICourseLabRepository labs,
    ICourseAssignmentRepository assignments,
    ILearnerCourseEnrollmentRepository enrollments,
    ILearnerLectureProgressRepository lectureProgress,
    ILearnerSubmissionRepository submissions,
    ISkillPassportRepository passportRepository,
    ISkillCatalogRepository catalogRepository,
    IUserRepository userRepository,
    ILearnerRepository learnerRepository)
{
    public const int MinDomainDenominator = 4;

    public static string? MapCategoryToSkillGraphDomain(CourseCategory? category) => category switch
    {
        CourseCategory.Dsa => "DSA",
        CourseCategory.FullStackDevelopment or CourseCategory.WebAndApis => "Web & APIs",
        CourseCategory.Databases => "Databases",
        CourseCategory.ArtificialIntelligence or CourseCategory.DataScience => "AI & Data",
        CourseCategory.CloudAndDevOps => "Cloud & DevOps",
        CourseCategory.SystemDesign or CourseCategory.CyberSecurity => "System Design",
        _ => null,
    };

    public async Task TryRecordCompletionAndSyncSkillGraphAsync(
        Guid learnerId,
        Guid courseId,
        CancellationToken ct)
    {
        var course = await courses.Get()
            .AsNoTracking()
            .Where(c => c.Id == courseId && c.IsActive && !c.IsDeleted && c.IsPublished)
            .Select(c => new
            {
                c.Id,
                c.Category,
                IsUniversityCourse = c.ProgrammeCourses.Any(pc => !pc.IsDeleted && pc.IsActive),
            })
            .FirstOrDefaultAsync(ct);

        if (course is null || course.IsUniversityCourse || !course.Category.HasValue)
        {
            return;
        }

        var domain = MapCategoryToSkillGraphDomain(course.Category);
        if (domain is null)
        {
            return;
        }

        var enrollment = await enrollments.Get()
            .AsNoTracking()
            .Where(e => e.LearnerId == learnerId && e.CourseId == courseId && e.IsActive && !e.IsDeleted)
            .Select(e => new { e.Id, e.CompletedAt })
            .FirstOrDefaultAsync(ct);

        if (enrollment is null)
        {
            return;
        }

        if (enrollment.CompletedAt.HasValue)
        {
            return;
        }

        var isCompleted = await IsCourseCompletedAsync(learnerId, courseId, ct);
        if (!isCompleted)
        {
            return;
        }

        var now = DateTime.UtcNow;
        var updatedRows = await enrollments.Get()
            .Where(e => e.Id == enrollment.Id && e.CompletedAt == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(e => e.CompletedAt, now)
                .SetProperty(e => e.UpdatedAt, now), ct);

        if (updatedRows == 0)
        {
            return;
        }

        await SyncSkillGraphForLearnerAsync(learnerId, ct);
    }

    private async Task<bool> IsCourseCompletedAsync(Guid learnerId, Guid courseId, CancellationToken ct)
    {
        var activeModuleIds = await modules.Get()
            .AsNoTracking()
            .Where(m => m.CourseId == courseId && m.IsActive && !m.IsDeleted)
            .Select(m => m.Id)
            .ToListAsync(ct);

        if (activeModuleIds.Count == 0)
        {
            return false;
        }

        var activeLectureIds = await lectures.Get()
            .AsNoTracking()
            .Where(l => activeModuleIds.Contains(l.ModuleId) && l.IsActive && !l.IsDeleted)
            .Select(l => l.Id)
            .ToListAsync(ct);

        var activeLabIds = await labs.Get()
            .AsNoTracking()
            .Where(l => activeModuleIds.Contains(l.ModuleId) &&
                        l.IsActive &&
                        !l.IsDeleted &&
                        l.Visibility == ContentVisibility.VisibleToStudents &&
                        (!l.LectureId.HasValue || activeLectureIds.Contains(l.LectureId.Value)))
            .Select(l => l.Id)
            .ToListAsync(ct);

        var activeAssignmentIds = await assignments.Get()
            .AsNoTracking()
            .Where(a => activeModuleIds.Contains(a.ModuleId) &&
                        a.IsActive &&
                        !a.IsDeleted &&
                        a.Visibility == ContentVisibility.VisibleToStudents &&
                        (!a.LectureId.HasValue || activeLectureIds.Contains(a.LectureId.Value)))
            .Select(a => a.Id)
            .ToListAsync(ct);

        if (activeLectureIds.Count == 0 && activeLabIds.Count == 0 && activeAssignmentIds.Count == 0)
        {
            return false;
        }

        if (activeLectureIds.Count > 0)
        {
            var completedLecturesCount = await lectureProgress.Get()
                .AsNoTracking()
                .Where(p => p.LearnerId == learnerId &&
                            p.ProgrammeCourseId == null &&
                            p.IsActive &&
                            !p.IsDeleted &&
                            p.Status == LectureProgressStatus.Completed &&
                            activeLectureIds.Contains(p.LectureId))
                .Select(p => p.LectureId)
                .Distinct()
                .CountAsync(ct);

            if (completedLecturesCount < activeLectureIds.Count)
            {
                return false;
            }
        }

        if (activeLabIds.Count > 0)
        {
            var submittedLabCount = await submissions.Get()
                .AsNoTracking()
                .Where(s => s.LearnerId == learnerId &&
                            s.ProgrammeCourseId == null &&
                            s.IsActive &&
                            !s.IsDeleted &&
                            s.CourseLabId.HasValue &&
                            activeLabIds.Contains(s.CourseLabId.Value))
                .Select(s => s.CourseLabId!.Value)
                .Distinct()
                .CountAsync(ct);

            if (submittedLabCount < activeLabIds.Count)
            {
                return false;
            }
        }

        if (activeAssignmentIds.Count > 0)
        {
            var submittedAssignmentCount = await submissions.Get()
                .AsNoTracking()
                .Where(s => s.LearnerId == learnerId &&
                            s.ProgrammeCourseId == null &&
                            s.IsActive &&
                            !s.IsDeleted &&
                            s.CourseAssignmentId.HasValue &&
                            activeAssignmentIds.Contains(s.CourseAssignmentId.Value))
                .Select(s => s.CourseAssignmentId!.Value)
                .Distinct()
                .CountAsync(ct);

            if (submittedAssignmentCount < activeAssignmentIds.Count)
            {
                return false;
            }
        }

        return true;
    }

    private async Task SyncSkillGraphForLearnerAsync(Guid learnerId, CancellationToken ct)
    {
        var userId = await learnerRepository.Get()
            .AsNoTracking()
            .Where(l => l.Id == learnerId && l.IsActive && !l.IsDeleted)
            .Select(l => l.UserId)
            .FirstOrDefaultAsync(ct);

        if (userId == Guid.Empty)
        {
            return;
        }

        var initialized = await SkillPassportInitializer.GetOrCreateForUserAsync(
            passportRepository,
            catalogRepository,
            userRepository,
            learnerRepository,
            userId,
            createLearnerIfMissing: false,
            ct);

        if (initialized is null)
        {
            return;
        }

        var passport = await passportRepository.GetFullByUserIdAsync(userId, trackChanges: true, ct);
        if (passport is null)
        {
            return;
        }

        // Numerator: include all completed SkillOS courses even if later unpublished/archived.
        var completedCategories = await enrollments.Get()
            .AsNoTracking()
            .Where(e => e.LearnerId == learnerId &&
                        e.IsActive &&
                        !e.IsDeleted &&
                        e.CompletedAt != null &&
                        e.Course != null &&
                        !e.Course.IsDeleted &&
                        e.Course.Category != null &&
                        !e.Course.ProgrammeCourses.Any(pc => !pc.IsDeleted && pc.IsActive))
            .Select(e => e.Course!.Category!.Value)
            .ToListAsync(ct);

        var completedByDomain = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var cat in completedCategories)
        {
            var mapped = MapCategoryToSkillGraphDomain(cat);
            if (mapped is null) continue;
            completedByDomain[mapped] = completedByDomain.GetValueOrDefault(mapped) + 1;
        }

        if (completedByDomain.Count == 0)
        {
            return;
        }

        // Denominator: only currently published, active SkillOS courses per axis.
        var publishedCategories = await courses.Get()
            .AsNoTracking()
            .Where(c => c.IsActive &&
                        !c.IsDeleted &&
                        c.IsPublished &&
                        c.Category != null &&
                        !c.ProgrammeCourses.Any(pc => !pc.IsDeleted && pc.IsActive))
            .Select(c => c.Category!.Value)
            .ToListAsync(ct);

        var publishedByDomain = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var cat in publishedCategories)
        {
            var mapped = MapCategoryToSkillGraphDomain(cat);
            if (mapped is null) continue;
            publishedByDomain[mapped] = publishedByDomain.GetValueOrDefault(mapped) + 1;
        }

        var hasChanges = false;
        for (var i = 0; i < SkillPassportMapper.SkillGraphOrder.Length; i++)
        {
            var domain = SkillPassportMapper.SkillGraphOrder[i];
            if (!completedByDomain.TryGetValue(domain, out var completedCount) || completedCount <= 0)
            {
                continue;
            }

            var publishedCount = publishedByDomain.GetValueOrDefault(domain, 0);
            var denominator = Math.Max(publishedCount, MinDomainDenominator);
            var targetPercentage = Math.Clamp(
                (int)Math.Round(100.0 * completedCount / denominator, MidpointRounding.AwayFromZero),
                0,
                100);

            var existing = passport.SkillProficiencies.FirstOrDefault(r =>
                !r.IsDeleted &&
                SkillPassportMapper.NormalizeSkillGraphDomain(r.DomainName)
                    .Equals(domain, StringComparison.OrdinalIgnoreCase));

            if (existing is not null)
            {
                var updatedPercentage = Math.Max(existing.Percentage, targetPercentage);
                if (updatedPercentage > existing.Percentage)
                {
                    existing.UpdatePercentage(updatedPercentage);
                    existing.UpdatedAt = DateTime.UtcNow;
                    hasChanges = true;
                }
            }
            else
            {
                passport.SkillProficiencies.Add(
                    SkillPassportProficiency.Create(passport.Id, domain, targetPercentage, i + 1));
                hasChanges = true;
            }
        }

        if (hasChanges)
        {
            await passportRepository.SaveChangesAsync(ct);
        }
    }
}
