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

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLecture;

public class CreateCourseLectureHandler : IRequestHandler<CreateCourseLectureCommand, ErrorOr<CreatedLectureDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public CreateCourseLectureHandler(
        ICourseDetailRepository courses,
        ICourseCurriculumModuleRepository modules,
        ICourseCurriculumLectureRepository lectures,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _modules = modules;
        _lectures = lectures;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedLectureDto>> Handle(CreateCourseLectureCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var module = await _modules.Get()
            .Include(m => m.Course)
            .Include(m => m.Lectures)
            .FirstOrDefaultAsync(m => m.Id == request.ModuleId && !m.IsDeleted, cancellationToken);

        if (module is null || module.Course?.Slug.ToLower() != normalizedSlug)
        {
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var activeLectures = module.Lectures.Where(l => !l.IsDeleted).ToList();
        var maxOrder = activeLectures.Count > 0 ? activeLectures.Max(l => l.OrderIndex) : 0;
        var resolvedOrder = request.OrderIndex.HasValue && request.OrderIndex.Value > 0
            ? request.OrderIndex.Value
            : maxOrder + 1;

        var lectureNumber = !string.IsNullOrWhiteSpace(request.LectureNumber)
            ? request.LectureNumber.Trim()
            : $"{module.OrderIndex}.{resolvedOrder}";

        var now = DateTime.UtcNow;
        var lecture = new CourseCurriculumLecture
        {
            ModuleId = module.Id,
            LectureNumber = lectureNumber,
            Title = request.Title.Trim(),
            DurationFormatted = string.IsNullOrWhiteSpace(request.DurationFormatted) ? string.Empty : request.DurationFormatted.Trim(),
            DurationSeconds = request.DurationSeconds,
            VideoBlob = string.IsNullOrWhiteSpace(request.VideoBlob)
                ? null
                : CourseBlobUrlHelper.StripBlobSasQuery(_blobStorage, _publicContainer, request.VideoBlob.Trim()),
            IsFreePreview = request.IsFreePreview,
            OrderIndex = resolvedOrder,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false
        };

        await _lectures.AddAsync(lecture, cancellationToken);
        await _lectures.SaveChangesAsync(cancellationToken);

        return new CreatedLectureDto
        {
            LectureId = lecture.Id,
            LectureNumber = lecture.LectureNumber,
            Title = lecture.Title,
            DurationFormatted = lecture.DurationFormatted,
            DurationSeconds = request.DurationSeconds,
            VideoBlob = lecture.VideoBlob,
            IsFreePreview = lecture.IsFreePreview,
            OrderIndex = lecture.OrderIndex
        };
    }
}
