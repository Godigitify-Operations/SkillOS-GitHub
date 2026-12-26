using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseModule;

public class DeleteCourseModuleCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid ModuleId { get; set; }
}

public class DeleteCourseModuleHandler : IRequestHandler<DeleteCourseModuleCommand, ErrorOr<Success>>
{
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly ICourseLabRepository _labs;
    private readonly ICourseAssignmentRepository _assignments;
    private readonly ICourseResourceRepository _resources;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public DeleteCourseModuleHandler(
        ICourseCurriculumModuleRepository modules,
        ICourseCurriculumLectureRepository lectures,
        ICourseLabRepository labs,
        ICourseAssignmentRepository assignments,
        ICourseResourceRepository resources,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _modules = modules;
        _lectures = lectures;
        _labs = labs;
        _assignments = assignments;
        _resources = resources;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(DeleteCourseModuleCommand request, CancellationToken cancellationToken)
    {
        var isSuperAdmin = await SkillOsCourseHelper.IsSuperAdminAsync(_userRoles, _userContext, cancellationToken);
        var isSkillOsMentor = !isSuperAdmin && await SkillOsCourseHelper.IsSkillOSMentorAsync(_userRoles, _userContext, cancellationToken);

        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var module = await _modules.Get()
            .AsTracking()
            .Include(m => m.Course)
                .ThenInclude(c => c!.Instructor)
            .Include(m => m.Course)
                .ThenInclude(c => c!.ProgrammeCourses.Where(pc => !pc.IsDeleted))
                    .ThenInclude(pc => pc.Programme)
            .FirstOrDefaultAsync(
                m => m.Id == request.ModuleId && m.Course != null && m.Course.Slug.ToLower() == normalizedSlug && !m.IsDeleted,
                cancellationToken);

        if (module is null)
            return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

        var activeProgrammeCourses = module.Course?.ProgrammeCourses.Where(pc => !pc.IsDeleted).ToList() ?? [];
        var isAssignedSkillOsMentor = isSkillOsMentor &&
            activeProgrammeCourses.Count == 0 &&
            module.Course?.Instructor?.UserId == _userContext.UserId;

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

        var now = DateTime.UtcNow;

        await _lectures.Get()
            .Where(l => l.ModuleId == module.Id && !l.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(l => l.IsDeleted, true)
                .SetProperty(l => l.UpdatedAt, now)
                .SetProperty(l => l.UpdatedBy, _userContext.UserId), cancellationToken);

        await _labs.Get()
            .Where(l => l.ModuleId == module.Id && !l.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(l => l.IsDeleted, true)
                .SetProperty(l => l.UpdatedAt, now)
                .SetProperty(l => l.UpdatedBy, _userContext.UserId), cancellationToken);

        await _assignments.Get()
            .Where(a => a.ModuleId == module.Id && !a.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(a => a.IsDeleted, true)
                .SetProperty(a => a.UpdatedAt, now)
                .SetProperty(a => a.UpdatedBy, _userContext.UserId), cancellationToken);

        await _resources.Get()
            .Where(r => r.ModuleId == module.Id && !r.IsDeleted)
            .ExecuteUpdateAsync(s => s
                .SetProperty(r => r.IsDeleted, true)
                .SetProperty(r => r.UpdatedAt, now)
                .SetProperty(r => r.UpdatedBy, _userContext.UserId), cancellationToken);

        await _modules.SoftDeleteAsync(module, cancellationToken);

        return Result.Success;
    }
}
