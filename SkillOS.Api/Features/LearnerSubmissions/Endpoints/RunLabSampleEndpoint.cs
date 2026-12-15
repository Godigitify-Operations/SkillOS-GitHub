using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class RunLabSampleRequest
{
    public Guid WorkItemId { get; set; }
    public string? Language { get; set; }
    public string SourceCode { get; set; } = string.Empty;
}

[SkillOSAuthenticated]
public sealed class RunLabSampleEndpoint(IMediator mediator)
    : Endpoint<RunLabSampleRequest, Results<Ok<ApiResponse<RunLabSampleResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{WorkItemId:guid}/lab/run-sample");
        Group<LearnerSubmissionsGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.CodeExecutionRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Run practice lab code against sample test cases via JudgeBox";
            s.Description = "Executes the learner's code against non-hidden lab test cases without recording a submission.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<RunLabSampleResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RunLabSampleRequest req,
        CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(
            await mediator.Send(new RunLabSampleCommand(req.WorkItemId, req.Language, req.SourceCode), ct));
    }
}
