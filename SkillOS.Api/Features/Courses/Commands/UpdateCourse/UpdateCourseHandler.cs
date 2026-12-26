using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Courses.Commands.UpdateCourse;

public class UpdateCourseHandler : IRequestHandler<UpdateCourseCommand, ErrorOr<CreatedCourseDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IInstructorRepository _instructors;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IMentorInvitationRepository _mentorInvitations;
    private readonly AppConfiguration _configuration;
    private readonly IServiceScopeFactory _serviceScopeFactory;
    private readonly ILogger<UpdateCourseHandler> _logger;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseHandler(
        ICourseDetailRepository courses,
        IInstructorRepository instructors,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IMentorInvitationRepository mentorInvitations,
        AppConfiguration configuration,
        IServiceScopeFactory serviceScopeFactory,
        ILogger<UpdateCourseHandler> logger,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _instructors = instructors;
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
        UpdateCourseCommand request,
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
            .AsTracking()
            .AsSplitQuery()
            .Include(c => c.Instructor)
            .Include(c => c.Highlights)
            .Include(c => c.CareerOutcomes)
            .Include(c => c.Projects)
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

        var normalizedCode = SkillOsCourseHelper.NormalizeCourseCode(request.CourseCode);
        if (normalizedCode is not null)
        {
            var codeExists = await _courses.ExistsAsync(
                c => c.Id != course.Id && c.CourseCode != null && c.CourseCode.ToUpper() == normalizedCode && !c.IsDeleted,
                cancellationToken);
            if (codeExists)
            {
                return Error.Conflict(
                    ErrorCodes.Course.CourseCodeAlreadyExists,
                    _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
            }
        }

        await using var tx = await _courses.BeginTransactionAsync(cancellationToken);

        var now = DateTime.UtcNow;

        SkillOsMentorInviteHelper.InviteEmailJob? inviteJob = null;
        if (isSuperAdmin && request.NewInstructor is not null)
        {
            var created = SkillOsCourseHelper.BuildInstructor(request.NewInstructor, now);
            await _instructors.AddAsync(created, cancellationToken);
            course.InstructorId = created.Id;
            var inviteResult = await SkillOsMentorInviteHelper.PrepareLinkOrInviteAsync(
                course,
                created,
                request.NewInstructor.Email,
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

            inviteJob = inviteResult.Value;
        }
        else if (isSuperAdmin && request.InstructorId.HasValue && request.InstructorId.Value != Guid.Empty)
        {
            var exists = await _instructors.ExistsAsync(
                i => i.Id == request.InstructorId.Value && !i.IsDeleted,
                cancellationToken);
            if (!exists)
            {
                return Error.NotFound(
                    ErrorCodes.Course.InstructorNotFound,
                    _localizer[ErrorCodes.Course.InstructorNotFound]);
            }
            course.InstructorId = request.InstructorId.Value;
        }

        course.Title = request.Title.Trim();
        course.CourseCode = normalizedCode;
        course.Subtitle = request.Subtitle.Trim();
        course.Category = request.Category;
        course.DifficultyLevel = request.DifficultyLevel;
        course.Language = request.Language;
        course.BadgeText = string.IsNullOrWhiteSpace(request.BadgeText) ? null : request.BadgeText.Trim();
        course.DurationWeeks = request.DurationWeeks;
        course.TotalHours = request.TotalHours;
        course.BasePrice = request.BasePrice;
        course.DiscountedPrice = request.DiscountedPrice;
        course.DiscountExpiresAt = request.DiscountExpiresAt;
        course.ThumbnailBlob = request.ThumbnailBlob?.Trim() ?? string.Empty;
        course.PreviewVideoBlob = request.PreviewVideoBlob?.Trim() ?? string.Empty;
        course.PreviewVideoDuration = string.IsNullOrWhiteSpace(request.PreviewVideoDuration)
            ? null
            : request.PreviewVideoDuration.Trim();
        course.IsPublished = request.IsPublished;
        course.RelatedTopics = SkillOsCourseHelper.NormalizeTopics(request.RelatedTopics);
        course.UpdatedAt = now;

        course.Highlights.Clear();
        course.CareerOutcomes.Clear();
        course.Projects.Clear();

        SkillOsCourseHelper.PopulateCourseCollections(
            course,
            request.WhatYouWillLearn,
            request.TargetAudience,
            request.CareerOutcomes,
            request.Projects,
            now);

        await _courses.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        SkillOsMentorInviteHelper.DispatchInviteEmail(inviteJob, _serviceScopeFactory, _logger);

        return new CreatedCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = course.CourseCode,
        };
    }
}
