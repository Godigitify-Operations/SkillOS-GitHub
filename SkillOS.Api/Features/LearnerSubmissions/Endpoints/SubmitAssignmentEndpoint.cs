using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class SubmitAssignmentRequest
{
    public Guid WorkItemId { get; set; }
    public string? BlobKey { get; set; }
    public string? FileName { get; set; }
    public long? FileSizeBytes { get; set; }
    public string? ContentType { get; set; }
    public string? ExternalUrl { get; set; }
    public bool AcademicIntegrityDeclared { get; set; }
}

[SkillOSAuthenticated]
public sealed class SubmitAssignmentEndpoint(IMediator mediator)
    : Endpoint<SubmitAssignmentRequest, Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{WorkItemId:guid}/assignment");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(SubmitAssignmentRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new SubmitAssignmentCommand(
            req.WorkItemId, req.BlobKey, req.FileName, req.FileSizeBytes, req.ContentType, req.ExternalUrl, req.AcademicIntegrityDeclared), ct));
    }
}
