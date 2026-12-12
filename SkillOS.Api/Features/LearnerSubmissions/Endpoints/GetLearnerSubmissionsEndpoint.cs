using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

[SkillOSAuthenticated]
public sealed class GetLearnerSubmissionsEndpoint(IMediator mediator)
    : EndpointWithoutRequest<Results<Ok<ApiResponse<SubmissionsOverviewDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionsOverviewDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetLearnerSubmissions(), ct));
    }
}
