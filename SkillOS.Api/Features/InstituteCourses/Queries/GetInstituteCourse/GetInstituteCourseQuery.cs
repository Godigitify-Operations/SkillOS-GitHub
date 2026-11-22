using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourse;

public class GetInstituteCourseQuery : IRequest<ErrorOr<InstituteCourseDetailDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
}

