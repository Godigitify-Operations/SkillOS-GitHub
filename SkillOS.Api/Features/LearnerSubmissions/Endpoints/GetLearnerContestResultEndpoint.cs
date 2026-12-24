using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class GetLearnerContestResultRequest
{
    public Guid ContestId { get; set; }
}

[SkillOSAuthenticated]
public sealed class GetLearnerContestResultEndpoint(IMediator mediator)
    : Endpoint<GetLearnerContestResultRequest, Results<Ok<ApiResponse<LearnerContestResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("contests/{ContestId:guid}");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<LearnerContestResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetLearnerContestResultRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetLearnerContestResult(req.ContestId), ct));
    }
}
