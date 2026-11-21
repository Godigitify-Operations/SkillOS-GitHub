using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Queries.GetUniversityCourses;

namespace SkillOS.Api.Features.Courses.Endpoints;

public class GetUniversityCoursesEndpoint : Endpoint<
    GetUniversityCoursesQuery,
    Results<Ok<ApiResponse<UniversityCoursesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetUniversityCoursesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/courses/university");
        // Public read-only catalogue of published university programmes and courses (no PII).
        AllowAnonymous();
        Options(x => x.WithTags("Courses"));
        Summary(s =>
        {
            s.Summary = "List university programme courses";
            s.Description = "Returns paginated university syllabus courses for a programme and optional semester, along with university and programme metadata.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UniversityCoursesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetUniversityCoursesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
