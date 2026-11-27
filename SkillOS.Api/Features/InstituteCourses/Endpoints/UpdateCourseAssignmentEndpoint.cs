using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseAssignment;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateCourseAssignmentEndpoint : Endpoint<
    UpdateCourseAssignmentCommand,
    Results<Ok<ApiResponse<CourseAssignmentDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCourseAssignmentEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("courses/{courseSlug}/assignments/{assignmentId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Update a course assignment";
            s.Description = "Modifies an existing assignment within a course.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CourseAssignmentDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCourseAssignmentCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result, "Assignment updated successfully");
    }
}
