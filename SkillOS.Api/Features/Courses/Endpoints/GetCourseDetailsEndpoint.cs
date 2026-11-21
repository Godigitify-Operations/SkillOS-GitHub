using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Queries.GetCourseDetails;

namespace SkillOS.Api.Features.Courses.Endpoints;

public class GetCourseDetailsEndpoint : Endpoint<
    GetCourseDetailsQuery,
    Results<Ok<ApiResponse<CourseDetailsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCourseDetailsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/courses/{Slug}");
        // Public read-only course syllabus/details for published courses (no PII).
        AllowAnonymous();
        Options(x => x.WithTags("Courses"));
        Summary(s =>
        {
            s.Summary = "Get course details by slug";
            s.Description = "Returns the full course details payload including curriculum modules, lessons, projects, instructor, highlights, career outcomes, and reviews.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CourseDetailsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCourseDetailsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}

