using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetCoursesByStage;

public class GetCoursesByStageQuery : IRequest<ErrorOr<CoursesByStageResponseDto>>
{
    public string? Stage { get; set; }
}
