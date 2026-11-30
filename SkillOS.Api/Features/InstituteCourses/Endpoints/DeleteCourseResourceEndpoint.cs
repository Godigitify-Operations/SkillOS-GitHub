using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseResource;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public class DeleteCourseResourceEndpoint : Endpoint<
    DeleteCourseResourceCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteCourseResourceEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("courses/{courseSlug}/resources/{resourceId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a course resource";
            s.Description = "Soft deletes a course resource.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        DeleteCourseResourceCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
