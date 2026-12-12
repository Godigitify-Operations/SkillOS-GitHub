using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLecture;

public class CreateCourseLectureCommand : IRequest<ErrorOr<CreatedLectureDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid ModuleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? LectureNumber { get; set; }
    public string? DurationFormatted { get; set; }
    public int? DurationSeconds { get; set; }
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int? OrderIndex { get; set; }
}
