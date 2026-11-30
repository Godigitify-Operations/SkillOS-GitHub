using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetCourseMetadata;

public class GetCourseMetadataHandler : IRequestHandler<GetCourseMetadataQuery, ErrorOr<CourseMetadataDto>>
{
    private readonly IStringLocalizer _localizer;

    public GetCourseMetadataHandler(IStringLocalizer localizer)
    {
        _localizer = localizer;
    }

    public Task<ErrorOr<CourseMetadataDto>> Handle(
        GetCourseMetadataQuery request,
        CancellationToken cancellationToken)
    {
        var categories = Enum.GetValues<CourseCategory>()
            .Select(c => new LookupOptionDto
            {
                Id = (int)c,
                Name = _localizer[$"CourseCategory_{c}"].Value
            })
            .ToList();

        var difficulties = Enum.GetValues<CourseDifficulty>()
            .Select(d => new LookupOptionDto
            {
                Id = (int)d,
                Name = _localizer[$"CourseDifficulty_{d}"].Value
            })
            .ToList();

        return Task.FromResult<ErrorOr<CourseMetadataDto>>(new CourseMetadataDto
        {
            Categories = categories,
            Difficulties = difficulties
        });
    }
}
