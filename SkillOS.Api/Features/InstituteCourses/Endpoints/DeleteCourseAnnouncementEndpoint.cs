using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

public sealed record DeleteCourseAnnouncementRequest
{
    public Guid AnnouncementId { get; init; }
}

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Delete)]
public sealed class DeleteCourseAnnouncementEndpoint(IMediator mediator)
    : Endpoint<DeleteCourseAnnouncementRequest, Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("course-announcements/{AnnouncementId:guid}");
        Group<InstituteCoursesGroup>();
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        DeleteCourseAnnouncementRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new DeleteCourseAnnouncement(req.AnnouncementId), ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
