using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseResource;

public class CreateCourseResourceHandler : IRequestHandler<CreateCourseResourceCommand, ErrorOr<CourseResourceDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseResourceRepository _resources;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public CreateCourseResourceHandler(
        ICourseDetailRepository courses,
        ICourseResourceRepository resources,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _resources = resources;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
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

        if (!request.LectureId.HasValue || request.LectureId.Value == Guid.Empty)
            return Error.Validation(ErrorCodes.Validation.Required, _localizer[ErrorCodes.Validation.Required]);

        var lecture = module.Lectures.FirstOrDefault(l => l.Id == request.LectureId.Value);
        if (lecture is null)
            return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

        var targetLectureId = lecture.Id;
        var lectureTitle = lecture.Title;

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
            CourseId = course.Id,
            ModuleId = module.Id,
            LectureId = targetLectureId,
            Title = request.Title.Trim(),
            ResourceType = request.ResourceType,
            ResourceUrl = CourseBlobUrlHelper.StripBlobSasQuery(
                _blobStorage,
                _publicContainer,
                request.ResourceUrl.Trim(),
                request.ResourceType),
            FileSizeBytes = request.FileSizeBytes,
            OrderIndex = nextOrderIndex,
            IsActive = true
        };

        await _resources.AddAsync(resource, cancellationToken);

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
