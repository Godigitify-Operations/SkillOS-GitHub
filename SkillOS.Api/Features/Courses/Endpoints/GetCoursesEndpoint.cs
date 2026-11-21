using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Queries.GetCourses;

namespace SkillOS.Api.Features.Courses.Endpoints;

public class GetCoursesEndpoint : Endpoint<
    GetCoursesQuery,
    Results<Ok<ApiResponse<PagedResult<CourseSummaryDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCoursesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/courses");
        // Public read-only catalog of published courses (no PII); mirrors /api/catalog/courses.
        AllowAnonymous();
        Options(x => x.WithTags("Courses"));
        Summary(s =>
        {
            s.Summary = "Get published courses";
            s.Description = "Returns a paged list of published courses from tbl_courses_detail.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<CourseSummaryDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCoursesQuery req,
        CancellationToken ct)
    {
        req.PromoteUnknownQueryKeysToFilters(HttpContext.Request.Query);

        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
