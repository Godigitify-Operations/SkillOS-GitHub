using System.Text.RegularExpressions;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateInstituteCourse;

public class CreateInstituteCourseHandler : IRequestHandler<CreateInstituteCourseCommand, ErrorOr<CreatedInstituteCourseDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeRepository _programmes;
    private readonly IInstructorRepository _instructors;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly IStringLocalizer _localizer;

    public CreateInstituteCourseHandler(
        ICourseDetailRepository courses,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeRepository programmes,
        IInstructorRepository instructors,
        ICourseCurriculumModuleRepository modules,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _programmeCourses = programmeCourses;
        _programmes = programmes;
        _instructors = instructors;
        _modules = modules;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedInstituteCourseDto>> Handle(
        CreateInstituteCourseCommand request,
        CancellationToken cancellationToken)
    {
        var programme = await _programmes.FindFirstAsync(
            p => p.Id == request.DepartmentId && !p.IsDeleted,
            cancellationToken);

        if (programme is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, $"Department {request.DepartmentId}"]);
        }

        var normalizedCode = request.CourseCode.Trim().ToUpperInvariant();
        var codeExists = await _programmeCourses.ExistsAsync(
            pc => pc.ProgrammeId == request.DepartmentId &&
                  pc.CourseCode.ToUpper() == normalizedCode &&
                  !pc.IsDeleted,
            cancellationToken);

        if (codeExists)
        {
            return Error.Conflict(
                ErrorCodes.Course.CourseCodeAlreadyExists,
                _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
        }

        var instructor = await _instructors.Get()
            .FirstOrDefaultAsync(i => !i.IsDeleted, cancellationToken);

        if (instructor is null)
        {
            instructor = new Instructor
            {
                Id = Guid.NewGuid(),
                Name = $"{programme.Name} Faculty",
                Title = "Department Faculty",
                Bio = "Faculty and instructional curriculum committee.",
                IsVerified = true,
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };
            await _instructors.AddAsync(instructor, cancellationToken);
            await _instructors.SaveChangesAsync(cancellationToken);
        }

        var baseSlug = GenerateSlug($"{normalizedCode}-{request.Title}");
        var slug = baseSlug;
        var counter = 1;
        while (await _courses.ExistsAsync(c => c.Slug == slug && !c.IsDeleted, cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }

        var course = new CourseDetail
        {
            Title = request.Title.Trim(),
            Slug = slug,
            Subtitle = request.Subtitle?.Trim() ?? string.Empty,
            Language = request.Language,
            Category = request.Category,
            DifficultyLevel = request.DifficultyLevel,
            DurationWeeks = request.DurationWeeks,
            TotalHours = request.TotalHours,
            InstructorId = instructor.Id,
            BasePrice = 0,
            DiscountedPrice = 0,
            IsActive = true,
            IsPublished = true,
            CreatedAt = DateTime.UtcNow,
        };

        await _courses.AddAsync(course, cancellationToken);
        await _courses.SaveChangesAsync(cancellationToken);

        var maxDisplayOrder = await _programmeCourses.Get()
            .Where(pc => pc.ProgrammeId == request.DepartmentId && pc.Semester == request.Semester && !pc.IsDeleted)
            .Select(pc => (int?)pc.DisplayOrder)
            .MaxAsync(cancellationToken) ?? 0;

        var programmeCourse = new ProgrammeCourse
        {
            ProgrammeId = request.DepartmentId,
            CourseId = course.Id,
            CourseCode = normalizedCode,
            Semester = request.Semester,
            Credits = request.Credits,
            DisplayOrder = maxDisplayOrder + 1,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };

        await _programmeCourses.AddAsync(programmeCourse, cancellationToken);
        await _programmeCourses.SaveChangesAsync(cancellationToken);

        var moduleTitle = !string.IsNullOrWhiteSpace(request.InitialModuleName)
            ? request.InitialModuleName.Trim()
            : "Unit 1: Course Overview & Introduction";

        var initialModule = new CourseCurriculumModule
        {
            CourseId = course.Id,
            Title = moduleTitle,
            OrderIndex = 1,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };

        await _modules.AddAsync(initialModule, cancellationToken);
        await _modules.SaveChangesAsync(cancellationToken);

        return new CreatedInstituteCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = programmeCourse.CourseCode,
            DepartmentId = programme.Id,
            DepartmentName = programme.Name,
            Semester = programmeCourse.Semester,
            Credits = programmeCourse.Credits ?? 0,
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
