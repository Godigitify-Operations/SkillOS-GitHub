using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseAssignment;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseAssignmentEndpoint : Endpoint<
    CreateCourseAssignmentCommand,
    Results<Created<ApiResponse<CourseAssignmentDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseAssignmentEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("courses/{courseSlug}/assignments");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Create a course assignment";
            s.Description = "Adds an assignment to a lesson in a course module.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CourseAssignmentDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseAssignmentCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        var location = result.IsError
            ? $"/api/institute/courses/{req.CourseSlug}"
            : $"/api/institute/courses/{req.CourseSlug}/assignments/{result.Value.AssignmentId}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Assignment created successfully");
    }
}
