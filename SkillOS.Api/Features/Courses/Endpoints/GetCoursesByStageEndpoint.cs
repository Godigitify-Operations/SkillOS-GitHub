using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Queries.GetCoursesByStage;

namespace SkillOS.Api.Features.Courses.Endpoints;

public class GetCoursesByStageEndpoint : Endpoint<
    GetCoursesByStageQuery,
    Results<Ok<ApiResponse<CoursesByStageResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCoursesByStageEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("by-stage");
        Group<CoursesGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get degree courses by education stage";
            s.Description = "Returns the courses list for a given education stage or all courses grouped by stage.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CoursesByStageResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCoursesByStageQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
