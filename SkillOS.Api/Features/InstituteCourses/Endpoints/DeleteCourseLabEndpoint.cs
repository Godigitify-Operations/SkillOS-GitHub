using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLab;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public class DeleteCourseLabEndpoint : Endpoint<
    DeleteCourseLabCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteCourseLabEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("courses/{courseSlug}/labs/{labId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a course lab";
            s.Description = "Soft deletes a course coding lab.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        DeleteCourseLabCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? req.CourseSlug;
        if (Route<Guid>("labId") != Guid.Empty)
        {
            req.LabId = Route<Guid>("labId");
        }
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
