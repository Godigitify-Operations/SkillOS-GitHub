using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseModule;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public class DeleteCourseModuleEndpoint : Endpoint<
    DeleteCourseModuleCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteCourseModuleEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("courses/{courseSlug}/modules/{moduleId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a course module";
            s.Description = "Soft deletes a course curriculum module and its child items.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        DeleteCourseModuleCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? req.CourseSlug;
        if (Route<Guid>("moduleId") != Guid.Empty)
        {
            req.ModuleId = Route<Guid>("moduleId");
        }
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
