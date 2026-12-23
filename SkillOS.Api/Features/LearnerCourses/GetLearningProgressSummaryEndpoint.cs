using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerCourses;

[SkillOSAuthenticated]
public sealed class GetLearningProgressSummaryEndpoint(IMediator mediator)
    : EndpointWithoutRequest<Results<Ok<ApiResponse<LearningProgressSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("learning-progress");
        Group<LearnerCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Get learner learning progress summary";
            s.Description = "Returns semester courses in progress, certificates earned, and 6-month learning hours for the authenticated learner.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearningProgressSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetLearningProgressSummary(), ct));
    }
}
