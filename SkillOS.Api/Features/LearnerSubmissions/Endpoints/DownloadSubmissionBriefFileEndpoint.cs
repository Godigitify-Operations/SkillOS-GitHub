using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class DownloadSubmissionBriefFileRequest
{
    public Guid WorkItemId { get; set; }
    public Guid FileId { get; set; }
}

[SkillOSAuthenticated]
public sealed class DownloadSubmissionBriefFileEndpoint(IMediator mediator)
    : Endpoint<DownloadSubmissionBriefFileRequest, Results<Ok<ApiResponse<SubmissionMediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{WorkItemId:guid}/brief-files/{FileId:guid}/download");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionMediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(DownloadSubmissionBriefFileRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new DownloadSubmissionBriefFile(req.WorkItemId, req.FileId), ct));
    }
}
