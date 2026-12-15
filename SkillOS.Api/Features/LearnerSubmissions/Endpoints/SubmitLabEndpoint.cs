using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class SubmitLabRequest
{
    public Guid WorkItemId { get; set; }
    public string? Language { get; set; }
    public string? SourceCode { get; set; }
    public string? BlobKey { get; set; }
    public string? FileName { get; set; }
    public long? FileSizeBytes { get; set; }
    public string? ContentType { get; set; }
    public string? ExternalUrl { get; set; }
    public bool AcademicIntegrityDeclared { get; set; }
}

[SkillOSAuthenticated]
public sealed class SubmitLabEndpoint(IMediator mediator)
    : Endpoint<SubmitLabRequest, Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{WorkItemId:guid}/lab");
        Group<LearnerSubmissionsGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.CodeExecutionRateLimitPolicy));
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(SubmitLabRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new SubmitLabCommand(
            req.WorkItemId, req.Language, req.SourceCode, req.BlobKey, req.FileName, req.FileSizeBytes, req.ContentType, req.ExternalUrl, req.AcademicIntegrityDeclared), ct));
    }
}
