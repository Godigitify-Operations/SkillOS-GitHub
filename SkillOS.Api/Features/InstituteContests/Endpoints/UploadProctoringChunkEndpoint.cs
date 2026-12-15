using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Features.InstituteContests.Commands.UploadProctoringChunk;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed class UploadProctoringChunkRequest
{
    [QueryParam]
    public int ChunkIndex { get; set; }

    [QueryParam]
    public string? MediaType { get; set; }

    [QueryParam]
    public Guid? ContestId { get; set; }

    [QueryParam]
    public string? InviteKey { get; set; }
}

[SkillOSAuthenticated]
[RequestSizeLimit(25_000_000)] // 25 MB max per recording chunk
public sealed class UploadProctoringChunkEndpoint : Endpoint<
    UploadProctoringChunkRequest,
    Results<Ok<ApiResponse<UploadProctoringChunkResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly ISender _sender;

    public UploadProctoringChunkEndpoint(ISender sender)
    {
        _sender = sender;
    }

    public override void Configure()
    {
        Post("{slug}/proctoring/chunks");
        Group<LearnerContestsGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.ProctoringChunkRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Upload a numbered proctoring recording chunk";
            s.Description = "Uploads a small numbered MediaRecorder chunk for an active participant in a live contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UploadProctoringChunkResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UploadProctoringChunkRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var file = Files.Count > 0 ? Files[0] : null;
        await using var stream = file?.OpenReadStream();

        var result = await _sender.Send(
            new UploadProctoringChunkCommand(
                slug,
                req.ChunkIndex,
                req.MediaType,
                req.ContestId,
                req.InviteKey,
                stream,
                file?.Length ?? 0,
                file?.ContentType),
            ct);

        return ResponseHandler.ProcessErrorOrOk(result, "Proctoring chunk uploaded");
    }
}
