using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.LearnerCourses;

public sealed record AcademicContext(Guid LearnerId, Guid UniversityId, string UniversityName,
    string? UniversityLogo, Guid CohortId, string BatchName, int ProgrammeId, string ProgrammeName,
    int Semester, List<int> Semesters);

/// <summary>Single authorization boundary for all learner course content. Never uses catalogue fallbacks.</summary>
public sealed class LearnerCourseAccessService(
    IUserRepository users,
    ILearnerRepository learners,
    ICohortMemberRepository cohortMembers,
    IProgrammeCourseRepository programmeCourses,
    UserContext user,
    IStringLocalizer localizer)
{
    public async Task<ErrorOr<AcademicContext>> ResolveAsync(CancellationToken ct)
    {
        if (user.UserId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.LearnerCourse.Unauthorized, localizer[ErrorCodes.LearnerCourse.Unauthorized]);
        if (!await users.Get().AnyAsync(x => x.Id == user.UserId && x.IsActive &&
            x.UserRoles.Any(r => r.RoleId == SystemRoles.Learner && r.IsActive), ct))
            return Error.Forbidden(ErrorCodes.LearnerCourse.LearnerRequired, localizer[ErrorCodes.LearnerCourse.LearnerRequired]);
        var learner = await learners.Get().FirstOrDefaultAsync(x => x.UserId == user.UserId && x.IsActive, ct);
        if (learner?.UniversityId == null || learner.CohortId == null) return Incomplete();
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

    public IQueryable<ProgrammeCourse> Courses(AcademicContext context) => programmeCourses.Get()
        .Where(x => x.IsActive && (x.CohortId == context.CohortId || x.CohortId == null) &&
            x.ProgrammeId == context.ProgrammeId && x.Semester == context.Semester &&
            x.Course != null && x.Course.IsActive && x.Course.IsPublished);

    public Error Incomplete() => Error.Forbidden(ErrorCodes.LearnerCourse.EnrollmentIncomplete, localizer[ErrorCodes.LearnerCourse.EnrollmentIncomplete]);
    public static Error NotFound(IStringLocalizer? localizer = null) => Error.NotFound(
        ErrorCodes.LearnerCourse.NotFound,
        localizer != null ? localizer[ErrorCodes.LearnerCourse.NotFound].Value : "This course content is not available in your assigned semester.");
}
