using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateInstituteCourse;

public class UpdateInstituteCourseHandler : IRequestHandler<UpdateInstituteCourseCommand, ErrorOr<CreatedInstituteCourseDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeRepository _programmes;
    private readonly ICohortRepository _cohorts;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public UpdateInstituteCourseHandler(
        ICourseDetailRepository courses,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeRepository programmes,
        ICohortRepository cohorts,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _programmeCourses = programmeCourses;
        _programmes = programmes;
        _cohorts = cohorts;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedInstituteCourseDto>> Handle(
        UpdateInstituteCourseCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.FindFirstAsync(
            c => c.Slug.ToLower() == normalizedSlug && !c.IsDeleted,
            cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var pc = await _programmeCourses.FindFirstAsync(
            x => x.CourseId == course.Id && !x.IsDeleted,
            cancellationToken);

        var isStandaloneSkillOs = request.IsSkillOsCourse || (pc is null && request.DepartmentId <= 0);
        if (isStandaloneSkillOs)
        {
            var isSuperAdmin = await _userRoles.ExistsAsync(
                ur => ur.UserId == _userContext.UserId && ur.RoleId == SystemRoles.Administrator && !ur.IsDeleted && ur.IsActive,
                cancellationToken);
            if (!isSuperAdmin)
            {
                return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
            }
        }
        var normalizedCode = string.IsNullOrWhiteSpace(request.CourseCode)
            ? (isStandaloneSkillOs ? (course.CourseCode ?? "SKILLOS") : "SKILLOS")
            : request.CourseCode.Trim().ToUpperInvariant();

        if (isStandaloneSkillOs && !string.IsNullOrWhiteSpace(request.CourseCode))
        {
            var codeExists = await _courses.ExistsAsync(
                c => c.Id != course.Id && c.CourseCode != null && c.CourseCode.ToUpper() == normalizedCode && !c.IsDeleted,
                cancellationToken);
            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
            }
        }

        Programme? programme = null;
        Cohort? cohort = null;
        if (!isStandaloneSkillOs)
        {
            programme = await _programmes.FindFirstAsync(
                p => p.Id == request.DepartmentId && !p.IsDeleted,
                cancellationToken);

            if (programme is null)
            {
                return Error.NotFound(
                    ErrorCodes.Course.DepartmentNotFound,
                    _localizer[ErrorCodes.Course.DepartmentNotFound, request.DepartmentId]);
            }

            if (request.CohortId.HasValue && request.CohortId.Value != Guid.Empty)
            {
                cohort = await _cohorts.FindFirstAsync(
                    c => c.Id == request.CohortId.Value &&
                         c.UniversityId == programme.UniversityId &&
                         !c.IsDeleted,
                    cancellationToken);

                if (cohort is null)
                {
                    return Error.NotFound(
                        ErrorCodes.Cohort.NotFound,
                        _localizer[ErrorCodes.Cohort.NotFound]);
                }

                if (cohort.ProgrammeId != request.DepartmentId || !cohort.IsActive)
                {
                    return Error.Validation(
                        ErrorCodes.Cohort.ProgrammeMismatch,
                        _localizer[ErrorCodes.Cohort.ProgrammeMismatch]);
                }
            }

            var batchScope = await _instructorBatchScope.ResolveAsync(programme.UniversityId, cancellationToken);
            if (batchScope.IsBatchScoped)
            {
                if (pc is null ||
                    cohort is null ||
                    !pc.CohortId.HasValue ||
                    !batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId) ||
                    !batchScope.HasCohort(pc.CohortId.Value) ||
                    !batchScope.AssignedProgrammeIds.Contains(programme.Id) ||
                    !batchScope.HasCohort(cohort.Id))
                {
                    return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
                }
            }

            var codeExists = await _programmeCourses.ExistsAsync(
                p => p.ProgrammeId == request.DepartmentId &&
                     p.CourseCode.ToUpper() == normalizedCode &&
                     p.CohortId == request.CohortId && p.Semester == request.Semester &&
                     (pc == null || p.Id != pc.Id) &&
                     !p.IsDeleted,
                cancellationToken);

            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
            }
        }

        await using var tx = await _courses.BeginTransactionAsync(cancellationToken);

        if (!isStandaloneSkillOs && programme is not null)
        {
            if (pc != null)
            {
                pc.CourseCode = normalizedCode;
                pc.ProgrammeId = request.DepartmentId;
                pc.CohortId = cohort?.Id;
                pc.Semester = request.Semester;
                pc.Credits = request.Credits;
                pc.UpdatedAt = DateTime.UtcNow;

                await _programmeCourses.UpdateAsync(pc, cancellationToken);
            }
            else
            {
                var newPc = new ProgrammeCourse
                {
                    CourseId = course.Id,
                    ProgrammeId = request.DepartmentId,
                    CohortId = cohort?.Id,
                    CourseCode = normalizedCode,
                    Semester = request.Semester,
                    Credits = request.Credits,
                    CreatedAt = DateTime.UtcNow,
                    IsActive = true
                };
                await _programmeCourses.AddAsync(newPc, cancellationToken);
            }
        }

        course.Title = request.Title.Trim();
        if (isStandaloneSkillOs && !string.IsNullOrWhiteSpace(request.CourseCode))
        {
            course.CourseCode = normalizedCode;
        }
        if (request.Subtitle != null)
        {
            course.Subtitle = request.Subtitle.Trim();
        }
        if (isStandaloneSkillOs && request.Category.HasValue)
        {
            course.Category = request.Category.Value;
        }
        else if (!isStandaloneSkillOs)
        {
            course.Category = null;
        }
        course.DifficultyLevel = request.DifficultyLevel;
        if (request.DurationWeeks > 0)
        {
            course.DurationWeeks = request.DurationWeeks;
        }
        if (request.TotalHours > 0)
        {
            course.TotalHours = request.TotalHours;
        }
        if (request.ThumbnailBlob != null)
        {
            course.ThumbnailBlob = request.ThumbnailBlob.Trim();
        }
        course.UpdatedAt = DateTime.UtcNow;

        await _courses.UpdateAsync(course, cancellationToken);
        await tx.CommitAsync(cancellationToken);

        return new CreatedInstituteCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = isStandaloneSkillOs ? normalizedCode : normalizedCode,
            DepartmentId = programme?.Id ?? 0,
            DepartmentName = programme?.Name ?? "SkillOS",
            CohortId = isStandaloneSkillOs ? null : cohort?.Id,
            CohortName = isStandaloneSkillOs ? null : cohort?.Name,
            Semester = isStandaloneSkillOs ? 0 : request.Semester,
            Credits = isStandaloneSkillOs ? 0 : request.Credits
        };
    }
}
