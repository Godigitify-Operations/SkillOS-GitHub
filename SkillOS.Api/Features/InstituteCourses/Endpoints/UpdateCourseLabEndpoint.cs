using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateCourseLabEndpoint : Endpoint<
    UpdateCourseLabCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCourseLabEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("/api/institute/courses/{CourseSlug}/labs/{LabId}");
        Options(x => x.WithTags("InstituteCourses"));
        Summary(s =>
        {
            s.Summary = "Update a course lab";
            s.Description = "Replaces a lab's fields. Omitted (null) starter files, attachments or test cases are left unchanged; a supplied list replaces them.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCourseLabCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
