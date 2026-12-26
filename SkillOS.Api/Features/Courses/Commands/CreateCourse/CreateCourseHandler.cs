using ErrorOr;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Courses.Commands.CreateCourse;

public class CreateCourseHandler : IRequestHandler<CreateCourseCommand, ErrorOr<CreatedCourseDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IInstructorRepository _instructors;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IMentorInvitationRepository _mentorInvitations;
    private readonly AppConfiguration _configuration;
    private readonly IServiceScopeFactory _serviceScopeFactory;
    private readonly ILogger<CreateCourseHandler> _logger;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public CreateCourseHandler(
        ICourseDetailRepository courses,
        IInstructorRepository instructors,
        ICourseCurriculumModuleRepository modules,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IMentorInvitationRepository mentorInvitations,
        AppConfiguration configuration,
        IServiceScopeFactory serviceScopeFactory,
        ILogger<CreateCourseHandler> logger,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _instructors = instructors;
        _modules = modules;
        _users = users;
        _userRoles = userRoles;
        _mentorInvitations = mentorInvitations;
        _configuration = configuration;
        _serviceScopeFactory = serviceScopeFactory;
        _logger = logger;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedCourseDto>> Handle(
        CreateCourseCommand request,
        CancellationToken cancellationToken)
    {
        var isSuperAdmin = await SkillOsCourseHelper.IsSuperAdminAsync(_userRoles, _userContext, cancellationToken);
        var isSkillOsMentor = !isSuperAdmin && await SkillOsCourseHelper.IsSkillOSMentorAsync(_userRoles, _userContext, cancellationToken);
        if (!isSuperAdmin && !isSkillOsMentor)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var normalizedCode = SkillOsCourseHelper.NormalizeCourseCode(request.CourseCode);
        if (normalizedCode is not null)
        {
            var codeExists = await _courses.ExistsAsync(
                c => c.CourseCode != null && c.CourseCode.ToUpper() == normalizedCode && !c.IsDeleted,
                cancellationToken);
            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
            }
        }

        await using var tx = await _courses.BeginTransactionAsync(cancellationToken);

        var instructor = await ResolveInstructorAsync(
            request.InstructorId,
            request.NewInstructor,
            isSkillOsMentor,
            cancellationToken);
        if (instructor.IsError)
        {
            return instructor.Errors;
        }

        var baseSlug = SkillOsCourseHelper.GenerateSlug(request.Title);
        if (baseSlug.Length > 180)
        {
            baseSlug = baseSlug[..180].TrimEnd('-');
        }

        var slug = baseSlug;
        var counter = 1;
        while (await _courses.ExistsAsync(c => c.Slug == slug && !c.IsDeleted, cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }

        var now = DateTime.UtcNow;

        var course = new CourseDetail
        {
            Title = request.Title.Trim(),
            Slug = slug,
            CourseCode = normalizedCode,
            Subtitle = request.Subtitle.Trim(),
            Language = request.Language,
            Category = request.Category,
            DifficultyLevel = request.DifficultyLevel,
            BadgeText = string.IsNullOrWhiteSpace(request.BadgeText) ? null : request.BadgeText.Trim(),
            DurationWeeks = request.DurationWeeks,
            TotalHours = request.TotalHours,
            BasePrice = request.BasePrice,
            DiscountedPrice = request.DiscountedPrice,
            DiscountExpiresAt = request.DiscountExpiresAt,
            ThumbnailBlob = request.ThumbnailBlob?.Trim() ?? string.Empty,
            PreviewVideoBlob = request.PreviewVideoBlob?.Trim() ?? string.Empty,
            PreviewVideoDuration = string.IsNullOrWhiteSpace(request.PreviewVideoDuration)
                ? null
                : request.PreviewVideoDuration.Trim(),
            RelatedTopics = SkillOsCourseHelper.NormalizeTopics(request.RelatedTopics),
            InstructorId = instructor.Value.Id,
            IsActive = true,
            IsPublished = request.IsPublished,
            CreatedAt = now,
        };

        SkillOsCourseHelper.PopulateCourseCollections(
            course,
            request.WhatYouWillLearn,
            request.TargetAudience,
            request.CareerOutcomes,
            request.Projects,
            now);

        await _courses.AddAsync(course, cancellationToken);

        if (!string.IsNullOrWhiteSpace(request.InitialModuleName))
        {
            var initialModule = new CourseCurriculumModule
            {
                CourseId = course.Id,
                Title = request.InitialModuleName.Trim(),
                OrderIndex = 1,
                IsActive = true,
                CreatedAt = now,
            };

            await _modules.AddAsync(initialModule, cancellationToken);
        }

        var inviteResult = await SkillOsMentorInviteHelper.PrepareLinkOrInviteAsync(
            course,
            instructor.Value,
            request.NewInstructor?.Email,
            _userContext.UserId,
            _users,
            _instructors,
            _mentorInvitations,
            _configuration,
            _localizer,
            now,
            cancellationToken);

        if (inviteResult.IsError)
        {
            return inviteResult.Errors;
        }

        await _courses.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        SkillOsMentorInviteHelper.DispatchInviteEmail(inviteResult.Value, _serviceScopeFactory, _logger);

        return new CreatedCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = course.CourseCode,
        };
    }

    private async Task<ErrorOr<Instructor>> ResolveInstructorAsync(
        Guid? instructorId,
        CourseInstructorInputDto? newInstructor,
        bool isSkillOsMentor,
        CancellationToken cancellationToken)
    {
        if (isSkillOsMentor)
        {
            var ownInstructor = await _instructors.FindFirstAsync(
                i => i.UserId == _userContext.UserId && !i.IsDeleted,
                cancellationToken);
            if (ownInstructor is not null)
            {
                return ownInstructor;
            }

            var user = await _users.FindFirstAsync(
                u => u.Id == _userContext.UserId && !u.IsDeleted,
                cancellationToken);
            var fullName = !string.IsNullOrWhiteSpace(user?.UserName)
                ? user.UserName.Trim()
                : _userContext.UserName;
            if (string.IsNullOrWhiteSpace(fullName))
            {
                fullName = "SkillOS Mentor";
            }

            var mentorInstructor = new Instructor
            {
                UserId = _userContext.UserId,
                Name = fullName,
                Title = "SkillOS Mentor",
                Bio = string.Empty,
                IsVerified = true,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            };
            await _instructors.AddAsync(mentorInstructor, cancellationToken);
            return mentorInstructor;
        }
        if (newInstructor is not null)
        {
            var created = SkillOsCourseHelper.BuildInstructor(newInstructor, DateTime.UtcNow);
            await _instructors.AddAsync(created, cancellationToken);
            return created;
        }

        if (instructorId.HasValue && instructorId.Value != Guid.Empty)
        {
            var existing = await _instructors.FindFirstAsync(
                i => i.Id == instructorId.Value && !i.IsDeleted,
                cancellationToken);
            if (existing is null)
            {
                return Error.NotFound(
                    ErrorCodes.Course.InstructorNotFound,
                    _localizer[ErrorCodes.Course.InstructorNotFound]);
            }
            return existing;
        }

        var fallback = await _instructors.FindFirstAsync(
            i => i.Id == SystemInstructors.DefaultSkillOsInstructorId && !i.IsDeleted,
            cancellationToken);

        if (fallback is null)
        {
            fallback = new Instructor
            {
                Id = SystemInstructors.DefaultSkillOsInstructorId,
                Name = "SkillOS Faculty",
                Title = "Industry Curriculum Team",
                Bio = "Designed and reviewed by SkillOS engineering mentors and industry practitioners.",
                IsVerified = true,
                ExperienceYears = "10+",
                TotalCourses = "15+",
                TotalLearners = "25k+",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            };
            await _instructors.AddAsync(fallback, cancellationToken);
        }

        return fallback;
    }
}
