using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Courses.Queries.GetAdminCourseDetail;

public class GetAdminCourseDetailHandler : IRequestHandler<GetAdminCourseDetailQuery, ErrorOr<AdminCourseDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IBlobStorageService _blobStorage;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly string _publicContainer;

    public GetAdminCourseDetailHandler(
        ICourseDetailRepository courses,
        IBlobStorageService blobStorage,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer,
        AppConfiguration configuration)
    {
        _courses = courses;
        _blobStorage = blobStorage;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
        _publicContainer = configuration.Storage.PublicContainer;
    }

    public async Task<ErrorOr<AdminCourseDetailDto>> Handle(
        GetAdminCourseDetailQuery request,
        CancellationToken cancellationToken)
    {
        var isSuperAdmin = await SkillOsCourseHelper.IsSuperAdminAsync(_userRoles, _userContext, cancellationToken);
        var isSkillOsMentor = !isSuperAdmin && await SkillOsCourseHelper.IsSkillOSMentorAsync(_userRoles, _userContext, cancellationToken);
        if (!isSuperAdmin && !isSkillOsMentor)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        var course = await _courses.Get()
            .AsNoTracking()
            .AsSplitQuery()
            .Include(c => c.Instructor)
            .Include(c => c.Highlights.Where(h => h.IsActive))
            .Include(c => c.CareerOutcomes.Where(o => o.IsActive))
            .Include(c => c.Projects.Where(p => p.IsActive))
            .FirstOrDefaultAsync(
                c => c.Slug == normalizedSlug
                     && !c.IsDeleted
                     && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted),
                cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.Slug]);
        }

        if (!isSuperAdmin && course.Instructor?.UserId != _userContext.UserId)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        return new AdminCourseDetailDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = course.CourseCode,
            Subtitle = course.Subtitle,
            Category = course.Category,
            DifficultyLevel = course.DifficultyLevel,
            Language = course.Language,
            BadgeText = course.BadgeText,
            DurationWeeks = course.DurationWeeks,
            TotalHours = course.TotalHours,
            BasePrice = course.BasePrice,
            DiscountedPrice = course.DiscountedPrice,
            DiscountExpiresAt = course.DiscountExpiresAt,
            ThumbnailBlob = course.ThumbnailBlob,
            ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, course.ThumbnailBlob),
            PreviewVideoBlob = course.PreviewVideoBlob,
            PreviewVideoUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, course.PreviewVideoBlob),
            PreviewVideoDuration = course.PreviewVideoDuration,
            IsPublished = course.IsPublished,
            RelatedTopics = course.RelatedTopics ?? [],
            InstructorId = course.InstructorId,
            Instructor = course.Instructor is null
                ? null
                : new InstructorDto
                {
                    Id = course.Instructor.Id,
                    Name = course.Instructor.Name,
                    Title = course.Instructor.Title,
                    Bio = course.Instructor.Bio,
                    AvatarUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, course.Instructor.AvatarBlob),
                    IsVerified = course.Instructor.IsVerified,
                    ExperienceYears = course.Instructor.ExperienceYears,
                    TotalCourses = course.Instructor.TotalCourses,
                    TotalLearners = course.Instructor.TotalLearners,
                },
            WhatYouWillLearn = course.Highlights
                .Where(h => h.Type == HighlightType.WhatYouWillLearn)
                .OrderBy(h => h.OrderIndex)
                .Select(h => new CourseHighlightInputDto
                {
                    Title = h.Title,
                    Description = h.Description,
                    IconBlob = h.IconBlob,
                })
                .ToList(),
            TargetAudience = course.Highlights
                .Where(h => h.Type == HighlightType.TargetAudience)
                .OrderBy(h => h.OrderIndex)
                .Select(h => new CourseHighlightInputDto
                {
                    Title = h.Title,
                    Description = h.Description,
                    IconBlob = h.IconBlob,
                })
                .ToList(),
            CareerOutcomes = course.CareerOutcomes
                .OrderBy(o => o.OrderIndex)
                .Select(o => new CourseCareerOutcomeInputDto
                {
                    RoleTitle = o.RoleTitle,
                    Description = o.Description,
                    AverageSalary = o.AverageSalary,
                })
                .ToList(),
            Projects = course.Projects
                .OrderBy(p => p.OrderIndex)
                .Select(p => new CourseProjectInputDto
                {
                    Title = p.Title,
                    Description = p.Description,
                    ThumbnailUrl = p.ThumbnailUrl,
                    ToolsUsed = p.ToolsUsed ?? [],
                })
                .ToList(),
        };
    }
}
