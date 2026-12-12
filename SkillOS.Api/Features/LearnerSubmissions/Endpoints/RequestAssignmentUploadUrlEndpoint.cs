using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class RequestAssignmentUploadUrlRequest
{
    public Guid WorkItemId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
}

[SkillOSAuthenticated]
public sealed class RequestAssignmentUploadUrlEndpoint(IMediator mediator)
    : Endpoint<RequestAssignmentUploadUrlRequest, Results<Ok<ApiResponse<SubmissionUploadUrlDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{WorkItemId:guid}/upload-url");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionUploadUrlDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(RequestAssignmentUploadUrlRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new RequestAssignmentUploadUrl(req.WorkItemId, req.FileName, req.FileSizeBytes), ct));
    }
}
