using System.Text.RegularExpressions;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateInstituteCourse;

public class CreateInstituteCourseHandler : IRequestHandler<CreateInstituteCourseCommand, ErrorOr<CreatedInstituteCourseDto>>
{
    private static readonly Guid DefaultDepartmentFacultyInstructorId = Guid.Parse("9e1a6c20-4b7d-4e3a-9f12-200000000001");

    private readonly ICourseDetailRepository _courses;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeRepository _programmes;
    private readonly ICohortRepository _cohorts;
    private readonly IInstructorRepository _instructors;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public CreateInstituteCourseHandler(
        ICourseDetailRepository courses,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeRepository programmes,
        ICohortRepository cohorts,
        IInstructorRepository instructors,
        ICourseCurriculumModuleRepository modules,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _programmeCourses = programmeCourses;
        _programmes = programmes;
        _cohorts = cohorts;
        _instructors = instructors;
        _modules = modules;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedInstituteCourseDto>> Handle(
        CreateInstituteCourseCommand request,
        CancellationToken cancellationToken)
    {
        if (request.IsSkillOsCourse)
        {
            var isSuperAdmin = await _userRoles.ExistsAsync(
                ur => ur.UserId == _userContext.UserId && ur.RoleId == SystemRoles.Administrator && !ur.IsDeleted && ur.IsActive,
                cancellationToken);
            if (!isSuperAdmin)
            {
                return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
            }

            var skillOsCode = request.CourseCode.Trim().ToUpperInvariant();
            var codeExists = await _courses.ExistsAsync(
                c => c.CourseCode != null && c.CourseCode.ToUpper() == skillOsCode && !c.IsDeleted,
                cancellationToken);
            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, skillOsCode]);
            }
        }

        Programme? programme = null;
        Cohort? cohort = null;
        var normalizedCode = request.CourseCode.Trim().ToUpperInvariant();

        if (!request.IsSkillOsCourse)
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
                if (!batchScope.AssignedProgrammeIds.Contains(programme.Id) ||
                    cohort is null ||
                    !batchScope.HasCohort(cohort.Id))
                {
                    return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
                }
            }

            var codeExists = await _programmeCourses.ExistsAsync(
                pc => pc.ProgrammeId == request.DepartmentId &&
                      pc.CourseCode.ToUpper() == normalizedCode &&
                     pc.CohortId == request.CohortId && pc.Semester == request.Semester &&
                      !pc.IsDeleted,
                cancellationToken);

            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
            }
        }

        var instructor = await _instructors.FindFirstAsync(
            i => i.Id == DefaultDepartmentFacultyInstructorId && !i.IsDeleted,
            cancellationToken);

        if (instructor is null)
        {
            instructor = new Instructor
            {
                Id = DefaultDepartmentFacultyInstructorId,
                Name = "Department Faculty",
                Title = "Faculty of Engineering & Technology",
                Bio = "Curriculum designed by the Department Faculty and instructional curriculum committee.",
                IsVerified = true,
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };
            await _instructors.AddAsync(instructor, cancellationToken);
        }

        var baseSlug = GenerateSlug($"{normalizedCode}-{request.Title}");
        if (baseSlug.Length > 180)
        {
            baseSlug = baseSlug[..180].TrimEnd('-');
        }

        var slug = baseSlug;
        var counter = 1;
        while (await _courses.ExistsAsync(c => c.Slug == slug && !c.IsDeleted, cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }

        await using var tx = await _courses.BeginTransactionAsync(cancellationToken);

        var course = new CourseDetail
        {
            Title = request.Title.Trim(),
            Slug = slug,
            CourseCode = request.IsSkillOsCourse ? normalizedCode : null,
            Subtitle = request.Subtitle?.Trim() ?? string.Empty,
            Language = request.Language,
            Category = request.IsSkillOsCourse ? request.Category : null,
            DifficultyLevel = request.DifficultyLevel,
            DurationWeeks = request.DurationWeeks,
            TotalHours = request.TotalHours,
            ThumbnailBlob = request.ThumbnailBlob?.Trim() ?? string.Empty,
            InstructorId = instructor.Id,
            BasePrice = 0,
            DiscountedPrice = 0,
            IsActive = true,
            IsPublished = request.IsSkillOsCourse,
            CreatedAt = DateTime.UtcNow,
        };

        await _courses.AddAsync(course, cancellationToken);

        ProgrammeCourse? programmeCourse = null;
        if (!request.IsSkillOsCourse && programme is not null)
        {
            var maxDisplayOrder = await _programmeCourses.Get()
                .Where(pc => pc.ProgrammeId == request.DepartmentId && pc.Semester == request.Semester && !pc.IsDeleted)
                .Select(pc => (int?)pc.DisplayOrder)
                .MaxAsync(cancellationToken) ?? 0;

            programmeCourse = new ProgrammeCourse
            {
                ProgrammeId = request.DepartmentId,
                CohortId = cohort?.Id,
                CourseId = course.Id,
                CourseCode = normalizedCode,
                Semester = request.Semester,
                Credits = request.Credits,
                DisplayOrder = maxDisplayOrder + 1,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            };

            await _programmeCourses.AddAsync(programmeCourse, cancellationToken);
        }

        if (!string.IsNullOrWhiteSpace(request.InitialModuleName))
        {
            var initialModule = new CourseCurriculumModule
            {
                CourseId = course.Id,
                Title = request.InitialModuleName.Trim(),
                OrderIndex = 1,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            };

            await _modules.AddAsync(initialModule, cancellationToken);
        }

        await tx.CommitAsync(cancellationToken);

        return new CreatedInstituteCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = programmeCourse?.CourseCode ?? normalizedCode,
            DepartmentId = programme?.Id ?? 0,
            DepartmentName = programme?.Name ?? "SkillOS",
            CohortId = programmeCourse?.CohortId,
            CohortName = cohort?.Name,
            Semester = programmeCourse?.Semester ?? 0,
            Credits = programmeCourse?.Credits ?? 0,
        };
    }

    private static string GenerateSlug(string input)
    {
        var pattern = new Regex("[^a-z0-9\\-]");
        var slug = input.ToLowerInvariant()
            .Replace("&", "and")
            .Replace(" ", "-")
            .Replace("_", "-");
        slug = pattern.Replace(slug, "");
        slug = Regex.Replace(slug, "-+", "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
    }
}
