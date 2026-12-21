using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.DeleteInstituteCourse;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public sealed class DeleteInstituteCourseEndpoint : EndpointWithoutRequest<
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteInstituteCourseEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("courses/{courseSlug}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a course";
            s.Description = "Soft deletes an institute or SkillOS course and its active programme mappings.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var courseSlug = Route<string>("courseSlug") ?? string.Empty;
        var result = await _mediator.Send(new DeleteInstituteCourseCommand { CourseSlug = courseSlug }, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
