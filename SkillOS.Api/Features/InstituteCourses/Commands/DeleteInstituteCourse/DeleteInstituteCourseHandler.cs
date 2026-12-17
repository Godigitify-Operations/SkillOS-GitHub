using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteInstituteCourse;

public sealed class DeleteInstituteCourseHandler : IRequestHandler<DeleteInstituteCourseCommand, ErrorOr<Success>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ILearnerCourseEnrollmentRepository _enrollments;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public DeleteInstituteCourseHandler(
        ICourseDetailRepository courses,
        IProgrammeCourseRepository programmeCourses,
        ILearnerCourseEnrollmentRepository enrollments,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _programmeCourses = programmeCourses;
        _enrollments = enrollments;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteInstituteCourseCommand request,
        CancellationToken cancellationToken)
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
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .AsTracking()
            .Include(c => c.ProgrammeCourses.Where(pc => !pc.IsDeleted))
                .ThenInclude(pc => pc.Programme)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug && !c.IsDeleted, cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var activeProgrammeCourses = course.ProgrammeCourses
            .Where(pc => !pc.IsDeleted)
            .ToList();

        if (activeProgrammeCourses.Count == 0)
        {
            if (!tenant.IsSuperAdmin)
            {
                return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
            }
        }
        else if (!tenant.IsSuperAdmin &&
                 activeProgrammeCourses.Any(pc => pc.Programme?.UniversityId != tenant.UniversityId))
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                _localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        if (await _enrollments.ExistsAsync(e => e.CourseId == course.Id && !e.IsDeleted, cancellationToken))
        {
            return Error.Conflict(
                ErrorCodes.Course.HasActiveEnrollments,
                _localizer[ErrorCodes.Course.HasActiveEnrollments]);
        }

        if (activeProgrammeCourses.Count > 0)
        {
            await using var transaction = await _courses.BeginTransactionAsync(cancellationToken);
            try
            {
                await _programmeCourses.BulkSoftDeleteAsync(activeProgrammeCourses, cancellationToken);
                await _courses.SoftDeleteAsync(course, cancellationToken);
                await _courses.CommitTransactionAsync(transaction, cancellationToken);
            }
            catch
            {
                await _courses.RollbackTransactionAsync(transaction, cancellationToken);
                throw;
            }
        }
        else
        {
            await _courses.SoftDeleteAsync(course, cancellationToken);
        }

        return Result.Success;
    }
}
