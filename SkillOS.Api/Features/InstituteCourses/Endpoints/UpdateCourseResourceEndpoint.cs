using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseResource;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateCourseResourceEndpoint : Endpoint<
    UpdateCourseResourceCommand,
    Results<Ok<ApiResponse<CourseResourceDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCourseResourceEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("courses/{courseSlug}/resources/{resourceId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Update a course resource";
            s.Description = "Modifies an existing learning resource within a course.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CourseResourceDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCourseResourceCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Resource updated successfully");
    }
}
