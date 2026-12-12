using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLecture;

public class UpdateCourseLectureCommand : IRequest<ErrorOr<CreatedLectureDto>>
{
    public Guid LectureId { get; set; }
    public string CourseSlug { get; set; } = string.Empty;
    public string? Title { get; set; }
    public string? LectureNumber { get; set; }
    public string? DurationFormatted { get; set; }
    public int? DurationSeconds { get; set; }
    public string? VideoBlob { get; set; }
    public bool? IsFreePreview { get; set; }
}
