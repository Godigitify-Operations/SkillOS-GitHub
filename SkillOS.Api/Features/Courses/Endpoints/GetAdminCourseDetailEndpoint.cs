using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Queries.GetAdminCourseDetail;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.View)]
public class GetAdminCourseDetailEndpoint : Endpoint<
    GetAdminCourseDetailQuery,
    Results<Ok<ApiResponse<AdminCourseDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminCourseDetailEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("admin/{slug}");
        Group<CoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Get SkillOS course details for admin editing";
            s.Description = "Returns full SkillOS course fields including unpublished courses for the Super Admin edit form.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminCourseDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminCourseDetailQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
