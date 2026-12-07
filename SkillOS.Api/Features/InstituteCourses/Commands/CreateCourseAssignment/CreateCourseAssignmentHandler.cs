using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared.Sanitizer;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseAssignment;

public class CreateCourseAssignmentHandler : IRequestHandler<CreateCourseAssignmentCommand, ErrorOr<CourseAssignmentDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseAssignmentRepository _assignments;
    private readonly IStringLocalizer _localizer;

    public CreateCourseAssignmentHandler(
        ICourseDetailRepository courses,
        ICourseAssignmentRepository assignments,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _assignments = assignments;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseAssignmentDetailDto>> Handle(CreateCourseAssignmentCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .Include(c => c.Modules)
                .ThenInclude(m => m.Assignments)
            .Include(c => c.Modules)
                .ThenInclude(m => m.Lectures)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        var module = course.Modules.FirstOrDefault(m => m.Id == request.ModuleId);
        if (module is null)
            return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

        Guid? targetLectureId = null;
        string? targetLectureTitle = null;
        if (request.LectureId.HasValue && request.LectureId.Value != Guid.Empty)
        {
            var lecture = module.Lectures.FirstOrDefault(l => l.Id == request.LectureId.Value && !l.IsDeleted);
            if (lecture is null)
                return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);
            targetLectureId = lecture.Id;
            targetLectureTitle = lecture.Title;
        }

        var assignmentCode = request.AssignmentCode.Trim();
        var codeExists = await _assignments.ExistsAsync(
            a => a.AssignmentCode.ToLower() == assignmentCode.ToLower() && !a.IsDeleted,
            cancellationToken);
        if (codeExists)
            return Error.Conflict(ErrorCodes.Course.AssignmentCodeAlreadyExists, _localizer[ErrorCodes.Course.AssignmentCodeAlreadyExists, assignmentCode]);

        var now = DateTime.UtcNow;
        var nextAssignmentOrder = (module.Assignments.Max(a => (int?)a.OrderIndex) ?? 0) + 1;

        var assignment = new CourseAssignment
        {
            Id = Guid.NewGuid(),
            ModuleId = module.Id,
            LectureId = targetLectureId,
            AssignmentCode = assignmentCode,
            Title = request.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : HtmlContentSanitizer.Sanitize(request.Description),
            TotalPoints = request.TotalPoints,
            DueDate = request.DueDate,
            Visibility = request.Visibility,
            OrderIndex = nextAssignmentOrder,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        };

        await _assignments.AddAsync(assignment, cancellationToken);

        var dto = assignment.Adapt<CourseAssignmentDetailDto>();
        dto.LectureTitle = targetLectureTitle;
        return dto;
    }
}
