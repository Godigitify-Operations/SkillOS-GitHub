using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseResource;

public class UpdateCourseResourceHandler : IRequestHandler<UpdateCourseResourceCommand, ErrorOr<CourseResourceDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseResourceRepository _resources;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseResourceHandler(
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

    public async Task<ErrorOr<CourseResourceDetailDto>> Handle(UpdateCourseResourceCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var courseId = await _courses.Get()
            .AsNoTracking()
            .Where(c => c.Slug.ToLower() == normalizedSlug && !c.IsDeleted)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (courseId is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        var resource = await _resources.FindFirstAsync(
            r => r.Id == request.ResourceId &&
                 !r.IsDeleted &&
                 r.Lecture != null &&
                 r.Lecture.Module != null &&
                 r.Lecture.Module.CourseId == courseId.Value,
            cancellationToken);

        if (resource is null)
            return Error.NotFound(ErrorCodes.Course.ResourceNotFound, _localizer[ErrorCodes.Course.ResourceNotFound]);

        var lectureId = request.LectureId!.Value;

        var targetModule = await _courses.Get()
            .AsNoTracking()
            .Where(c => c.Id == courseId.Value)
            .SelectMany(c => c.Modules.Where(m => m.Id == request.ModuleId && !m.IsDeleted))
            .Select(m => new
            {
                m.Id,
                m.Title,
                Lecture = m.Lectures
                    .Where(l => l.Id == lectureId && !l.IsDeleted)
                    .Select(l => new { l.Id, l.Title })
                    .FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (targetModule is null)
            return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

        if (targetModule.Lecture is null)
            return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

        resource.CourseId = courseId.Value;
        resource.ModuleId = targetModule.Id;
        resource.LectureId = targetModule.Lecture.Id;
        resource.Title = request.Title.Trim();
        resource.ResourceType = request.ResourceType;
        resource.ResourceUrl = CourseBlobUrlHelper.StripBlobSasQuery(
            _blobStorage,
            _publicContainer,
            request.ResourceUrl.Trim(),
            request.ResourceType);
        resource.FileSizeBytes = request.FileSizeBytes;
        if (request.OrderIndex is > 0)
            resource.OrderIndex = request.OrderIndex.Value;
        resource.UpdatedAt = DateTime.UtcNow;

        await _resources.UpdateAsync(resource, cancellationToken);

        return new CourseResourceDetailDto
        {
            Id = resource.Id,
            LectureId = targetModule.Lecture.Id,
            LectureTitle = targetModule.Lecture.Title,
            ModuleId = targetModule.Id,
            ModuleTitle = targetModule.Title,
            Title = resource.Title,
            ResourceType = resource.ResourceType.ToString(),
            ResourceUrl = resource.ResourceUrl,
            FileSizeBytes = resource.FileSizeBytes,
            OrderIndex = resource.OrderIndex
        };
    }
}
