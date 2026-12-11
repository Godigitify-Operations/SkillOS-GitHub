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

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLecture;

public class UpdateCourseLectureHandler : IRequestHandler<UpdateCourseLectureCommand, ErrorOr<CreatedLectureDto>>
{
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseLectureHandler(
        ICourseCurriculumLectureRepository lectures,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _lectures = lectures;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedLectureDto>> Handle(UpdateCourseLectureCommand request, CancellationToken cancellationToken)
    {
        if (request.DurationSeconds is <= 0) return Error.Validation("Courses.InvalidDuration", "Duration must be positive.");
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var courseExists = await _lectures.Get()
            .AnyAsync(l => l.Id == request.LectureId && l.Module!.Course!.Slug.ToLower() == normalizedSlug && !l.IsDeleted, cancellationToken);

        if (!courseExists)
        {
            return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);
        }

        var lecture = await _lectures.FindFirstAsync(l => l.Id == request.LectureId && !l.IsDeleted, cancellationToken);
        if (lecture is null)
        {
            return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);
        }

        if (request.VideoBlob != null)
        {
            lecture.VideoBlob = string.IsNullOrWhiteSpace(request.VideoBlob)
                ? null
                : CourseBlobUrlHelper.StripBlobSasQuery(_blobStorage, _publicContainer, request.VideoBlob.Trim());
        }

        if (!string.IsNullOrWhiteSpace(request.Title))
        {
            lecture.Title = request.Title.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.LectureNumber))
        {
            lecture.LectureNumber = request.LectureNumber.Trim();
        }

        if (request.DurationFormatted != null)
        {
            lecture.DurationFormatted = request.DurationFormatted.Trim();
        }

        if (request.IsFreePreview.HasValue)
        {
            lecture.IsFreePreview = request.IsFreePreview.Value;
        }

        if (request.DurationSeconds.HasValue) lecture.DurationSeconds = request.DurationSeconds;
        lecture.UpdatedAt = DateTime.UtcNow;

        await _lectures.UpdateAsync(lecture, cancellationToken);

        return new CreatedLectureDto
        {
            LectureId = lecture.Id,
            LectureNumber = lecture.LectureNumber,
            Title = lecture.Title,
            DurationFormatted = lecture.DurationFormatted,
            DurationSeconds = lecture.DurationSeconds,
            VideoBlob = lecture.VideoBlob,
            IsFreePreview = lecture.IsFreePreview,
            OrderIndex = lecture.OrderIndex
        };
    }
}
