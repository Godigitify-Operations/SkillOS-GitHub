using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseModule;

public class CreateCourseModuleHandler : IRequestHandler<CreateCourseModuleCommand, ErrorOr<CourseModuleDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly IStringLocalizer _localizer;

    public CreateCourseModuleHandler(
        ICourseDetailRepository courses,
        ICourseCurriculumModuleRepository modules,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _modules = modules;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseModuleDetailDto>> Handle(CreateCourseModuleCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .Include(c => c.Modules)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug && !c.IsDeleted, cancellationToken);

        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        var now = DateTime.UtcNow;
        var activeModules = course.Modules.Where(m => !m.IsDeleted).ToList();
        var maxExistingOrder = activeModules.Count > 0 ? activeModules.Max(m => m.OrderIndex) : 0;
        
        int nextOrder;
        if (request.OrderIndex.HasValue && request.OrderIndex.Value > 0)
        {
            nextOrder = request.OrderIndex.Value;
            var collidingModules = activeModules.Where(m => m.OrderIndex >= nextOrder).OrderBy(m => m.OrderIndex).ToList();
            if (collidingModules.Count > 0)
            {
                foreach (var sibling in collidingModules)
                {
                    sibling.OrderIndex += 1;
                    sibling.UpdatedAt = now;
                }
                await _modules.BulkUpdateAsync(collidingModules, cancellationToken);
            }
        }
        else
        {
            nextOrder = maxExistingOrder + 1;
        }

        var module = new CourseCurriculumModule
        {
            CourseId = course.Id,
            Title = request.Title.Trim(),
            LessonCountSummary = !string.IsNullOrWhiteSpace(request.LectureCountSummary)
                ? request.LectureCountSummary.Trim()
                : $"{request.Lectures.Count} Lectures",
            OrderIndex = nextOrder,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false
        };

        var lectureOrder = 1;
        foreach (var l in request.Lectures)
        {
            var resolvedOrder = l.OrderIndex > 0 ? l.OrderIndex : lectureOrder;
            var lectureNumber = !string.IsNullOrWhiteSpace(l.LectureNumber)
                ? l.LectureNumber.Trim()
                : $"{nextOrder}.{resolvedOrder}";

            module.Lectures.Add(new CourseCurriculumLecture
            {
                Module = module,
                LectureNumber = lectureNumber,
                Title = l.Title.Trim(),
                DurationFormatted = string.IsNullOrWhiteSpace(l.DurationFormatted) ? string.Empty : l.DurationFormatted.Trim(),
                VideoBlob = string.IsNullOrWhiteSpace(l.VideoBlob) ? null : l.VideoBlob.Trim(),
                IsFreePreview = l.IsFreePreview,
                OrderIndex = resolvedOrder,
                CreatedAt = now,
                IsActive = true,
                IsDeleted = false
            });

            lectureOrder = Math.Max(lectureOrder, resolvedOrder) + 1;
        }

        await _modules.AddAsync(module, cancellationToken);

        course.TotalModules = activeModules.Count + 1;
        course.UpdatedAt = now;
        await _courses.UpdateAsync(course, cancellationToken);

        return new CourseModuleDetailDto
        {
            ModuleId = module.Id,
            CourseId = course.Id,
            Title = module.Title,
            LectureCountSummary = module.LessonCountSummary,
            OrderIndex = module.OrderIndex,
            Lectures = module.Lectures.OrderBy(l => l.OrderIndex).Select(l => new CreatedLectureDto
            {
                LectureId = l.Id,
                LectureNumber = l.LectureNumber,
                Title = l.Title,
                DurationFormatted = l.DurationFormatted,
                VideoBlob = l.VideoBlob,
                IsFreePreview = l.IsFreePreview,
                OrderIndex = l.OrderIndex
            }).ToList()
        };
    }
}
