using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseResource;

public class CreateCourseResourceHandler : IRequestHandler<CreateCourseResourceCommand, ErrorOr<CourseResourceDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly ICourseResourceRepository _resources;
    private readonly IStringLocalizer _localizer;

    public CreateCourseResourceHandler(
        ICourseDetailRepository courses,
        ICourseCurriculumModuleRepository modules,
        ICourseCurriculumLectureRepository lectures,
        ICourseResourceRepository resources,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _modules = modules;
        _lectures = lectures;
        _resources = resources;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseResourceDetailDto>> Handle(CreateCourseResourceCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .Include(c => c.Modules)
                .ThenInclude(m => m.Lectures)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        var module = course.Modules.FirstOrDefault(m => m.Id == request.ModuleId);
        if (module is null)
            return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

        Guid targetLectureId;
        string lectureTitle = string.Empty;

        if (request.LectureId.HasValue && request.LectureId.Value != Guid.Empty)
        {
            var lecture = module.Lectures.FirstOrDefault(l => l.Id == request.LectureId.Value);
            if (lecture is null)
                return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

            targetLectureId = lecture.Id;
            lectureTitle = lecture.Title;
        }
        else
        {
            var firstLecture = module.Lectures.OrderBy(l => l.OrderIndex).FirstOrDefault();
            if (firstLecture is not null)
            {
                targetLectureId = firstLecture.Id;
                lectureTitle = firstLecture.Title;
            }
            else
            {
                var newLecture = new CourseCurriculumLecture
                {
                    ModuleId = module.Id,
                    Title = $"{module.Title} Overview",
                    LectureNumber = $"{module.OrderIndex}.1",
                    DurationFormatted = "15 mins",
                    OrderIndex = 1,
                    IsActive = true
                };
                await _lectures.AddAsync(newLecture, cancellationToken);
                await _lectures.SaveChangesAsync(cancellationToken);
                targetLectureId = newLecture.Id;
                lectureTitle = newLecture.Title;
            }
        }

        var nextOrderIndex = request.OrderIndex;
        if (nextOrderIndex <= 0)
        {
            var maxIndex = await _resources.Get()
                .Where(r => r.LectureId == targetLectureId && !r.IsDeleted)
                .Select(r => (int?)r.OrderIndex)
                .MaxAsync(cancellationToken) ?? 0;
            nextOrderIndex = maxIndex + 1;
        }

        var resource = new CourseResource
        {
            LectureId = targetLectureId,
            Title = request.Title.Trim(),
            ResourceType = request.ResourceType,
            ResourceUrl = request.ResourceUrl.Trim(),
            FileSizeBytes = request.FileSizeBytes,
            OrderIndex = nextOrderIndex,
            IsActive = true
        };

        await _resources.AddAsync(resource, cancellationToken);
        await _resources.SaveChangesAsync(cancellationToken);

        return new CourseResourceDetailDto
        {
            Id = resource.Id,
            LectureId = targetLectureId,
            LectureTitle = lectureTitle,
            ModuleId = module.Id,
            ModuleTitle = module.Title,
            Title = resource.Title,
            ResourceType = resource.ResourceType.ToString(),
            ResourceUrl = resource.ResourceUrl,
            FileSizeBytes = resource.FileSizeBytes,
            OrderIndex = resource.OrderIndex
        };
    }
}
