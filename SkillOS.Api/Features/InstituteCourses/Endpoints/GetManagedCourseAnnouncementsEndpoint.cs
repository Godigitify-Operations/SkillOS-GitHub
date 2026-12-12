using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.View)]
public sealed class GetManagedCourseAnnouncementsEndpoint(IMediator mediator)
    : Endpoint<GetManagedCourseAnnouncements, Results<Ok<ApiResponse<List<ManagedAnnouncementDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("course-announcements/{ProgrammeCourseId:guid}");
        Group<InstituteCoursesGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<List<ManagedAnnouncementDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetManagedCourseAnnouncements req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
