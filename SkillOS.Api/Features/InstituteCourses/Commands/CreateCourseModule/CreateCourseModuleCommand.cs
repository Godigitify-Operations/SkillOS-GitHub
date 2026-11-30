using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseModule;

public class CreateCourseModuleCommand : IRequest<ErrorOr<CourseModuleDetailDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? LectureCountSummary { get; set; }
    public string? Summary { get => LectureCountSummary; set => LectureCountSummary = value; }
    public int? OrderIndex { get; set; }
    public List<CreateLectureItemDto> Lectures { get; set; } = [];
    public List<CreateLectureItemDto>? Lessons { set { if (value != null && Lectures.Count == 0) Lectures = value; } }
}
