using FastEndpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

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

public sealed record UploadProctoringChunkResponseDto(
    int ChunkIndex,
    string MediaType,
    string BlobKey,
    long SizeBytes,
    bool Stored);

[SkillOSAuthenticated]
[RequestSizeLimit(25_000_000)] // 25 MB max per recording chunk
public sealed class UploadProctoringChunkEndpoint : Endpoint<
    UploadProctoringChunkRequest,
    Results<Ok<ApiResponse<UploadProctoringChunkResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private static readonly HashSet<string> AllowedMediaTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "camera",
        "screen",
        "combined",
    };

    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;
    private readonly string _privateContainer;

    public UploadProctoringChunkEndpoint(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _blobStorage = blobStorage;
        _localizer = localizer;
        _userContext = userContext;
        _privateContainer = configuration.Storage.PrivateContainer;
    }

    public override void Configure()
    {
        Post("{slug}/proctoring/chunks");
        Group<LearnerContestsGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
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
        if (req.ChunkIndex < 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                "ChunkIndex must be non-negative.",
                [new SkillOSError(ErrorCodes.Contest.InvalidStatus, "chunkIndex", "ChunkIndex must be non-negative.")]));
        }

        if (Files.Count == 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                "Recording chunk file is required.",
                [new SkillOSError(ErrorCodes.Course.FileRequired, "file", "Recording chunk file is required.")]));
        }

        var slug = Route<string>("slug") ?? string.Empty;
        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
            _contests,
            _participants,
            _users,
            _learners,
            _invitations,
            _localizer,
            _userContext,
            slug,
            req.ContestId,
            req.InviteKey,
            requireLive: true,
            ct);

        if (accessResult.IsError)
        {
            return ResponseHandler.ProcessErrorOrOk<UploadProctoringChunkResponseDto>(accessResult.Errors);
        }

        var (contest, participant) = accessResult.Value;
        var rawMediaType = req.MediaType?.Trim().ToLowerInvariant() ?? "camera";
        var mediaType = AllowedMediaTypes.Contains(rawMediaType) ? rawMediaType : "camera";

        var file = Files[0];
        var contentType = string.IsNullOrWhiteSpace(file.ContentType) ? "video/webm" : file.ContentType;
        var blobKey = $"proctoring/{contest.Id}/{participant.Id}/{mediaType}/chunk-{req.ChunkIndex:D6}.webm";

        var stored = false;
        if (_blobStorage.IsConfigured)
        {
            await using var stream = file.OpenReadStream();
            await _blobStorage.UploadAsync(_privateContainer, blobKey, stream, contentType, ct);
            stored = true;
        }
        else
        {
            // Local development fallback when Azure Blob Storage is not configured.
            var localDir = Path.Combine(
                Path.GetTempPath(),
                "skillos-proctoring",
                contest.Id.ToString("N"),
                participant.Id.ToString("N"),
                mediaType);
            Directory.CreateDirectory(localDir);
            var localPath = Path.Combine(localDir, $"chunk-{req.ChunkIndex:D6}.webm");
            await using var sourceStream = file.OpenReadStream();
            await using var targetStream = File.Create(localPath);
            await sourceStream.CopyToAsync(targetStream, ct);
            stored = true;
        }

        ErrorOr.ErrorOr<UploadProctoringChunkResponseDto> result = new UploadProctoringChunkResponseDto(
            req.ChunkIndex,
            mediaType,
            blobKey,
            file.Length,
            stored);
        return ResponseHandler.ProcessErrorOrOk(result, "Proctoring chunk uploaded");
    }
}
