using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLecture;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public class DeleteCourseLectureEndpoint : Endpoint<
    DeleteCourseLectureCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteCourseLectureEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("courses/{courseSlug}/lectures/{lectureId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a course lecture";
            s.Description = "Soft deletes a course curriculum lecture.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        DeleteCourseLectureCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? req.CourseSlug;
        if (Route<Guid>("lectureId") != Guid.Empty)
        {
            req.LectureId = Route<Guid>("lectureId");
        }
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
