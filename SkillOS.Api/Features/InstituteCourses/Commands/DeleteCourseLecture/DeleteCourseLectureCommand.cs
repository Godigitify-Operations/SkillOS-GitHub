using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLecture;

public class DeleteCourseLectureCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid LectureId { get; set; }
}

public class DeleteCourseLectureHandler : IRequestHandler<DeleteCourseLectureCommand, ErrorOr<Success>>
{
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public DeleteCourseLectureHandler(
        ICourseCurriculumLectureRepository lectures,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _lectures = lectures;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(DeleteCourseLectureCommand request, CancellationToken cancellationToken)
    {
        var isSuperAdmin = await SkillOsCourseHelper.IsSuperAdminAsync(_userRoles, _userContext, cancellationToken);
        var isSkillOsMentor = !isSuperAdmin && await SkillOsCourseHelper.IsSkillOSMentorAsync(_userRoles, _userContext, cancellationToken);

        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var lecture = await _lectures.Get()
            .AsTracking()
            .Include(l => l.Module)
                .ThenInclude(m => m!.Course)
                    .ThenInclude(c => c!.Instructor)
            .Include(l => l.Module)
                .ThenInclude(m => m!.Course)
                    .ThenInclude(c => c!.ProgrammeCourses.Where(pc => !pc.IsDeleted))
                        .ThenInclude(pc => pc.Programme)
            .FirstOrDefaultAsync(
                l => l.Id == request.LectureId && l.Module != null && l.Module.Course != null && l.Module.Course.Slug.ToLower() == normalizedSlug && !l.IsDeleted,
                cancellationToken);

        if (lecture is null)
            return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

        var activeProgrammeCourses = lecture.Module?.Course?.ProgrammeCourses.Where(pc => !pc.IsDeleted).ToList() ?? [];
        var isAssignedSkillOsMentor = isSkillOsMentor &&
            activeProgrammeCourses.Count == 0 &&
            lecture.Module?.Course?.Instructor?.UserId == _userContext.UserId;

        if (!isSuperAdmin && !isAssignedSkillOsMentor)
        {
            var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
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
            if (activeProgrammeCourses.Count == 0 || activeProgrammeCourses.Any(pc => pc.Programme?.UniversityId != tenant.UniversityId))
            {
                return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
            }
        }

        await _lectures.SoftDeleteAsync(lecture, cancellationToken);

        return Result.Success;
    }
}
