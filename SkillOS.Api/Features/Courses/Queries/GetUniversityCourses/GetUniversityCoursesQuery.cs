using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetUniversityCourses;

public class GetUniversityCoursesQuery : IRequest<ErrorOr<UniversityCoursesResponseDto>>
{
    public int? Semester { get; set; }
    public int? ProgrammeId { get; set; }
    public Guid? UniversityId { get; set; }
    public string? Search { get; set; }
    public string? SortBy { get; set; }
    public string? SortDirection { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

