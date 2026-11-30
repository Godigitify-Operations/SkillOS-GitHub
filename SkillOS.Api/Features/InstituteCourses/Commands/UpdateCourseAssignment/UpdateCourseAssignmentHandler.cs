using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared.Sanitizer;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseAssignment;

public class UpdateCourseAssignmentHandler : IRequestHandler<UpdateCourseAssignmentCommand, ErrorOr<CourseAssignmentDetailDto>>
{
    private readonly ICourseAssignmentRepository _assignments;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseAssignmentHandler(
        ICourseAssignmentRepository assignments,
        ICourseCurriculumModuleRepository modules,
        IStringLocalizer localizer)
    {
        _assignments = assignments;
        _modules = modules;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseAssignmentDetailDto>> Handle(UpdateCourseAssignmentCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var courseInfo = await _assignments.Get()
            .AsNoTracking()
            .Where(a => a.Id == request.AssignmentId &&
                        !a.IsDeleted &&
                        a.Module != null &&
                        a.Module.Course != null &&
                        a.Module.Course.Slug.ToLower() == normalizedSlug)
            .Select(a => new { a.Module!.CourseId })
            .FirstOrDefaultAsync(cancellationToken);

        if (courseInfo is null)
            return Error.NotFound(ErrorCodes.Course.AssignmentNotFound, _localizer[ErrorCodes.Course.AssignmentNotFound]);

        var assignment = await _assignments.FindFirstAsync(
            a => a.Id == request.AssignmentId && !a.IsDeleted,
            cancellationToken);

        if (assignment is null)
            return Error.NotFound(ErrorCodes.Course.AssignmentNotFound, _localizer[ErrorCodes.Course.AssignmentNotFound]);

        var assignmentCode = request.AssignmentCode.Trim();
        var codeExists = await _assignments.ExistsAsync(
            a => a.AssignmentCode.ToLower() == assignmentCode.ToLower() && a.Id != assignment.Id && !a.IsDeleted,
            cancellationToken);
        if (codeExists)
            return Error.Conflict(ErrorCodes.Course.AssignmentCodeAlreadyExists, _localizer[ErrorCodes.Course.AssignmentCodeAlreadyExists, assignmentCode]);

        if (request.ModuleId.HasValue && request.ModuleId.Value != assignment.ModuleId)
        {
            var newModule = await _modules.FindFirstAsync(
                m => m.Id == request.ModuleId.Value && m.CourseId == courseInfo.CourseId && !m.IsDeleted,
                cancellationToken);
            if (newModule is null)
                return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

            assignment.ModuleId = newModule.Id;
        }

        assignment.AssignmentCode = assignmentCode;
        assignment.Title = request.Title.Trim();
        assignment.Description = string.IsNullOrWhiteSpace(request.Description) ? null : HtmlContentSanitizer.Sanitize(request.Description);
        assignment.TotalPoints = request.TotalPoints;
        assignment.DueDate = request.DueDate;
        assignment.Visibility = request.Visibility;
        assignment.UpdatedAt = DateTime.UtcNow;

        await _assignments.UpdateAsync(assignment, cancellationToken);

        return assignment.Adapt<CourseAssignmentDetailDto>();
    }
}
