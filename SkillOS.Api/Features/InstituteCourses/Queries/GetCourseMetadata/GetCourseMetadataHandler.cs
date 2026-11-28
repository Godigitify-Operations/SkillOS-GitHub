using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetCourseMetadata;

public class GetCourseMetadataHandler : IRequestHandler<GetCourseMetadataQuery, ErrorOr<CourseMetadataDto>>
{
    public Task<ErrorOr<CourseMetadataDto>> Handle(
        GetCourseMetadataQuery request,
        CancellationToken cancellationToken)
    {
        var categories = new List<LookupOptionDto>
        {
            new() { Id = (int)CourseCategory.ArtificialIntelligence, Name = "Artificial Intelligence" },
            new() { Id = (int)CourseCategory.DataScience, Name = "Data Science" },
            new() { Id = (int)CourseCategory.FullStackDevelopment, Name = "Full Stack Development" },
            new() { Id = (int)CourseCategory.CloudAndDevOps, Name = "Cloud & DevOps" },
            new() { Id = (int)CourseCategory.CyberSecurity, Name = "Cyber Security" },
            new() { Id = (int)CourseCategory.SystemDesign, Name = "System Design & Architecture" }
        };

        var difficulties = new List<LookupOptionDto>
        {
            new() { Id = (int)CourseDifficulty.Beginner, Name = "Beginner" },
            new() { Id = (int)CourseDifficulty.Intermediate, Name = "Intermediate" },
            new() { Id = (int)CourseDifficulty.Advanced, Name = "Advanced" }
        };

        return Task.FromResult<ErrorOr<CourseMetadataDto>>(new CourseMetadataDto
        {
            Categories = categories,
            Difficulties = difficulties
        });
    }
}
