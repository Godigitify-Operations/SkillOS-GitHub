using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class DownloadSubmissionAttemptRequest
{
    public Guid WorkItemId { get; set; }
    public Guid AttemptId { get; set; }
}

[SkillOSAuthenticated]
public sealed class DownloadSubmissionAttemptEndpoint(IMediator mediator)
    : Endpoint<DownloadSubmissionAttemptRequest, Results<Ok<ApiResponse<SubmissionMediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{WorkItemId:guid}/attempts/{AttemptId:guid}/download");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionMediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(DownloadSubmissionAttemptRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new DownloadSubmissionAttempt(req.WorkItemId, req.AttemptId), ct));
    }
}
