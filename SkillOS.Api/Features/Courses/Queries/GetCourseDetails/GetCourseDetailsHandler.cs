using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;

namespace SkillOS.Api.Features.Courses.Queries.GetCourseDetails;

public class GetCourseDetailsHandler : IRequestHandler<GetCourseDetailsQuery, ErrorOr<CourseDetailsDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _publicContainer;

    public GetCourseDetailsHandler(
        ICourseDetailRepository courses,
        IBlobStorageService blobStorage,
        IStringLocalizer localizer,
        AppConfiguration configuration)
    {
        _courses = courses;
        _blobStorage = blobStorage;
        _localizer = localizer;
        _publicContainer = configuration.Storage.PublicContainer;
    }

    public async Task<ErrorOr<CourseDetailsDto>> Handle(
        GetCourseDetailsQuery request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .AsSplitQuery()
            .Include(c => c.Instructor)
            .Include(c => c.Highlights.Where(h => h.IsActive))
            .Include(c => c.CareerOutcomes.Where(o => o.IsActive))
            .Include(c => c.Projects.Where(p => p.IsActive))
            .Include(c => c.Reviews.Where(r => r.IsActive))
            .Include(c => c.Modules.Where(m => m.IsActive))
                .ThenInclude(m => m.Lectures.Where(l => l.IsActive))
            .Include(c => c.Modules.Where(m => m.IsActive))
                .ThenInclude(m => m.Labs.Where(lab => !lab.IsDeleted && lab.IsActive && lab.Visibility == ContentVisibility.VisibleToStudents))
            .Include(c => c.Modules.Where(m => m.IsActive))
                .ThenInclude(m => m.Assignments.Where(a => !a.IsDeleted && a.IsActive && a.Visibility == ContentVisibility.VisibleToStudents))
            .Include(c => c.ProgrammeCourses.Where(pc => !pc.IsDeleted && pc.IsActive))
                .ThenInclude(pc => pc.Programme)
                    .ThenInclude(p => p!.University)
            .FirstOrDefaultAsync(c => c.Slug == normalizedSlug && c.IsPublished && c.IsActive, cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.Slug]);
        }

        var dto = course.Adapt<CourseDetailsDto>();
        var activeModulesById = course.Modules
            .Where(m => m.IsActive)
            .ToDictionary(m => m.Id);
        foreach (var moduleDto in dto.Modules)
        {
            if (!activeModulesById.TryGetValue(moduleDto.Id, out var moduleEntity))
                continue;

            foreach (var lab in moduleEntity.Labs.OrderBy(l => l.OrderIndex))
            {
                moduleDto.Lessons.Add(new LessonDto
                {
                    Id = lab.Id,
                    LessonNumber = string.IsNullOrWhiteSpace(lab.LabCode) ? $"L{lab.OrderIndex + 1}" : lab.LabCode,
                    Title = lab.Title,
                    LessonType = "Lab",
                    DurationFormatted = lab.TimeLimitMinutes.HasValue ? $"{lab.TimeLimitMinutes}m" : $"{lab.TotalPoints} pts",
                    OrderIndex = 1000 + lab.OrderIndex,
                });
            }

            foreach (var assignment in moduleEntity.Assignments.OrderBy(a => a.OrderIndex))
            {
                moduleDto.Lessons.Add(new LessonDto
                {
                    Id = assignment.Id,
                    LessonNumber = string.IsNullOrWhiteSpace(assignment.AssignmentCode) ? $"A{assignment.OrderIndex + 1}" : assignment.AssignmentCode,
                    Title = assignment.Title,
                    LessonType = "Assignment",
                    DurationFormatted = $"{assignment.TotalPoints} pts",
                    OrderIndex = 2000 + assignment.OrderIndex,
                });
            }
        }
        dto.TotalLessons = dto.Modules.Sum(m => m.Lessons.Count);
        var firstMapping = course.ProgrammeCourses
            .OrderBy(pc => pc.Semester)
            .ThenBy(pc => pc.DisplayOrder)
            .FirstOrDefault();
        if (firstMapping is not null)
        {
            dto.IsUniversityCourse = true;
            dto.CourseCode = firstMapping.CourseCode;
            dto.Semester = firstMapping.Semester;
            dto.Credits = firstMapping.Credits;
            dto.ProgrammeName = firstMapping.Programme?.Name;
            dto.UniversityName = firstMapping.Programme?.University?.Name;
        }

        // University curricula are delivered only through the membership-scoped learner API.
        if (dto.IsUniversityCourse)
        {
            dto.Modules = [];
            dto.Projects = [];
        }
        CourseMediaHelper.ResolveCourseDetailsUrls(_blobStorage, _publicContainer, dto);
        return dto;
    }
}
