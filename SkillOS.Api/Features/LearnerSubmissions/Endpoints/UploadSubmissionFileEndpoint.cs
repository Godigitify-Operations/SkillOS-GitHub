using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

[SkillOSAuthenticated]
[RequestSizeLimit(104_857_600)] // 100 MB
public sealed class UploadSubmissionFileEndpoint(IMediator mediator)
    : EndpointWithoutRequest<Results<Ok<ApiResponse<SubmissionUploadedFileDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{WorkItemId:guid}/upload");
        Group<LearnerSubmissionsGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionUploadedFileDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";

        var workItemId = Route<Guid>("WorkItemId");
        if (Files.Count == 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                "Please choose a file to upload.",
                [new SkillOSError(ErrorCodes.Submission.PayloadRequired, "file", "Please choose a file to upload.")]));
        }

        var file = Files[0];
        await using var stream = file.OpenReadStream();
        return ResponseHandler.ProcessErrorOrOk(
            await mediator.Send(new UploadSubmissionFileCommand(workItemId, file.FileName, file.Length, stream), ct));
    }
}
