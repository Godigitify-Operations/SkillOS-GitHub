using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetCourseMetadata;

public class GetCourseMetadataHandler : IRequestHandler<GetCourseMetadataQuery, ErrorOr<CourseMetadataDto>>
{
    private readonly IStringLocalizer _localizer;
    private readonly IInstructorRepository _instructors;

    public GetCourseMetadataHandler(
        IStringLocalizer localizer,
        IInstructorRepository instructors)
    {
        _localizer = localizer;
        _instructors = instructors;
    }

    public async Task<ErrorOr<CourseMetadataDto>> Handle(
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

        var languages = Enum.GetValues<CourseLanguage>()
            .Select(l => new LookupOptionDto
            {
                Id = (int)l,
                Name = _localizer[$"CourseLanguage_{l}"].Value
            })
            .ToList();

        var instructors = await _instructors.Get()
            .Where(i => i.IsActive
                && !i.IsDeleted
                && (i.UserId == null
                    || (i.User != null
                        && !i.User.IsDeleted
                        && i.User.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.SkillOSMentor)))
                && !i.Courses.Any(c => !c.IsDeleted && c.ProgrammeCourses.Any(pc => !pc.IsDeleted)))
            .OrderBy(i => i.Name)
            .Select(i => new InstructorOptionDto
            {
                Id = i.Id,
                Name = i.Name,
                Title = i.Title
            })
            .ToListAsync(cancellationToken);

        return new CourseMetadataDto
        {
            Categories = categories,
            Difficulties = difficulties,
            Languages = languages,
            Instructors = instructors
        };
    }
}
