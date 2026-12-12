using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.LearnerCourses;

public sealed record AcademicContext(Guid LearnerId, Guid UniversityId, string UniversityName,
    string? UniversityLogo, Guid CohortId, string BatchName, int ProgrammeId, string ProgrammeName,
    int Semester, List<int> Semesters);

public sealed record LearnerCourseAccess(
    Guid LearnerId,
    Guid CourseId,
    Guid? ProgrammeCourseId,
    Guid? UniversityId,
    string? UniversityName,
    string? ProgrammeName,
    int? Semester,
    string? CourseCode,
    decimal? Credits);

public sealed record LearnerAllowedCourses(
    Guid LearnerId,
    Guid? UniversityId,
    HashSet<Guid> CourseIds);

/// <summary>Single authorization boundary for all learner course content. Never uses catalogue fallbacks.</summary>
public sealed class LearnerCourseAccessService(
    IUserRepository users,
    ILearnerRepository learners,
    ICohortMemberRepository cohortMembers,
    IProgrammeCourseRepository programmeCourses,
    ILearnerCourseEnrollmentRepository enrollments,
    UserContext user,
    IStringLocalizer localizer)
{
    public async Task<ErrorOr<Learner>> ResolveLearnerAsync(CancellationToken ct)
    {
        if (user.UserId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.LearnerCourse.Unauthorized, localizer[ErrorCodes.LearnerCourse.Unauthorized]);
        if (!await users.Get().AnyAsync(x => x.Id == user.UserId && x.IsActive &&
            x.UserRoles.Any(r => r.RoleId == SystemRoles.Learner && r.IsActive), ct))
            return Error.Forbidden(ErrorCodes.LearnerCourse.LearnerRequired, localizer[ErrorCodes.LearnerCourse.LearnerRequired]);
        var learner = await learners.Get().FirstOrDefaultAsync(x => x.UserId == user.UserId && x.IsActive, ct);
        if (learner is null)
            return Incomplete();
        return learner;
    }

    public async Task<ErrorOr<AcademicContext>> ResolveAsync(CancellationToken ct)
    {
        var learnerResult = await ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        return await ResolveAcademicContextAsync(learnerResult.Value, ct);
    }

    public async Task<ErrorOr<AcademicContext>> ResolveAcademicContextAsync(Learner learner, CancellationToken ct)
    {
        if (learner.UniversityId == null || learner.CohortId == null) return Incomplete();
        var members = await cohortMembers.Get()
            .Include(x => x.Cohort!).ThenInclude(x => x.Programme)
            .Include(x => x.Cohort!).ThenInclude(x => x.University)
            .Where(x => x.LearnerId == learner.Id && x.CohortId == learner.CohortId &&
                x.IsActive && x.Status == CohortMemberStatus.Active && x.LeftAt == null).Take(2).ToListAsync(ct);
        if (members.Count != 1) return Incomplete();
        var member = members[0];
        var cohort = member.Cohort;
        if (cohort is null || !cohort.IsActive || cohort.UniversityId != learner.UniversityId ||
            cohort.University is not { IsActive: true } || cohort.Programme is not { IsActive: true } ||
            cohort.Programme.UniversityId != learner.UniversityId || cohort.Programme.Status != ProgrammeStatus.Active ||
            cohort.Status == CohortStatus.Cancelled || cohort.Status == CohortStatus.Completed ||
            member.Semester is null or < 1) return Incomplete();
        var semesters = cohort.Semesters.Append(cohort.CurrentSemester ?? 0).Where(x => x > 0).Distinct().Order().ToList();
        if (!semesters.Contains(member.Semester.Value)) return Incomplete();
        return new AcademicContext(learner.Id, learner.UniversityId.Value, cohort.University.Name,
            cohort.University.LogoUrl, cohort.Id, cohort.Name, cohort.Programme.Id, cohort.Programme.Name,
            member.Semester.Value, semesters);
    }

    public async Task<ErrorOr<LearnerCourseAccess>> ResolveCourseAccessBySlugAsync(string slug, CancellationToken ct)
    {
        var learnerResult = await ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learner = learnerResult.Value;
        var normalizedSlug = slug.Trim().ToLowerInvariant();

        var academic = await ResolveAcademicContextAsync(learner, ct);
        if (!academic.IsError)
        {
            var mapping = await Courses(academic.Value)
                .FirstOrDefaultAsync(x => x.Course!.Slug == normalizedSlug, ct);
            if (mapping is not null && mapping.CourseId.HasValue)
            {
                return new LearnerCourseAccess(
                    learner.Id, mapping.CourseId.Value, mapping.Id,
                    academic.Value.UniversityId, academic.Value.UniversityName,
                    academic.Value.ProgrammeName, academic.Value.Semester,
                    mapping.CourseCode, mapping.Credits);
            }
        }

        var enrollment = await enrollments.Get()
            .Include(x => x.Course)
            .FirstOrDefaultAsync(x =>
                x.LearnerId == learner.Id &&
                x.IsActive &&
                x.Course != null &&
                x.Course.IsActive &&
                x.Course.IsPublished &&
                x.Course.Slug == normalizedSlug, ct);

        if (enrollment is not null)
        {
            return new LearnerCourseAccess(
                learner.Id, enrollment.CourseId, null,
                learner.UniversityId, null, null, null, null, null);
        }

        return NotFound(localizer);
    }

    public async Task<ErrorOr<LearnerCourseAccess>> ResolveCourseAccessByCourseIdAsync(Guid courseId, CancellationToken ct)
    {
        var learnerResult = await ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learner = learnerResult.Value;

        var academic = await ResolveAcademicContextAsync(learner, ct);
        if (!academic.IsError)
        {
            var mapping = await Courses(academic.Value)
                .FirstOrDefaultAsync(x => x.CourseId == courseId, ct);
            if (mapping is not null && mapping.CourseId.HasValue)
            {
                return new LearnerCourseAccess(
                    learner.Id, mapping.CourseId.Value, mapping.Id,
                    academic.Value.UniversityId, academic.Value.UniversityName,
                    academic.Value.ProgrammeName, academic.Value.Semester,
                    mapping.CourseCode, mapping.Credits);
            }
        }

        var enrolled = await enrollments.Get()
            .AnyAsync(x =>
                x.LearnerId == learner.Id &&
                x.CourseId == courseId &&
                x.IsActive &&
                x.Course != null &&
                x.Course.IsActive &&
                x.Course.IsPublished, ct);

        if (enrolled)
        {
            return new LearnerCourseAccess(
                learner.Id, courseId, null,
                learner.UniversityId, null, null, null, null, null);
        }

        return NotFound(localizer);
    }

    public async Task<ErrorOr<LearnerAllowedCourses>> ResolveAllowedCoursesAsync(CancellationToken ct)
    {
        var learnerResult = await ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learner = learnerResult.Value;

        var courseIds = new HashSet<Guid>();
        var academic = await ResolveAcademicContextAsync(learner, ct);
        if (!academic.IsError)
        {
            var academicCourseIds = await Courses(academic.Value)
                .Where(x => x.CourseId.HasValue)
                .Select(x => x.CourseId!.Value)
                .ToListAsync(ct);
            foreach (var id in academicCourseIds) courseIds.Add(id);
        }

        var enrolledCourseIds = await enrollments.Get()
            .Where(x => x.LearnerId == learner.Id && x.IsActive && x.Course != null && x.Course.IsActive && x.Course.IsPublished)
            .Select(x => x.CourseId)
            .ToListAsync(ct);
        foreach (var id in enrolledCourseIds) courseIds.Add(id);

        return new LearnerAllowedCourses(learner.Id, learner.UniversityId, courseIds);
    }

    public IQueryable<ProgrammeCourse> Courses(AcademicContext context) => programmeCourses.Get()
        .Where(x => x.IsActive && (x.CohortId == context.CohortId || x.CohortId == null) &&
            x.ProgrammeId == context.ProgrammeId && x.Semester == context.Semester &&
            x.Course != null && x.Course.IsActive && x.Course.IsPublished);

    public Error Incomplete() => Error.Forbidden(ErrorCodes.LearnerCourse.EnrollmentIncomplete, localizer[ErrorCodes.LearnerCourse.EnrollmentIncomplete]);
    public static Error NotFound(IStringLocalizer? localizer = null) => Error.NotFound(
        ErrorCodes.LearnerCourse.NotFound,
        localizer != null ? localizer[ErrorCodes.LearnerCourse.NotFound].Value : "This course content is not available in your assigned semester.");
}
