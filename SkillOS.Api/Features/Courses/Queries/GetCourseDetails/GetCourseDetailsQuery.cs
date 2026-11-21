using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetCourseDetails;

public class GetCourseDetailsQuery : IRequest<ErrorOr<CourseDetailsDto>>
{
    public string Slug { get; set; } = string.Empty;
}

