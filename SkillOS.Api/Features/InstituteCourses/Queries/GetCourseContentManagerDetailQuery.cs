using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetCourseContentManagerDetailQuery : IRequest<ErrorOr<CourseContentManagerDetailDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
}

