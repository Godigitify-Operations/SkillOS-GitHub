using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Commands.UploadProctoringChunk;

public sealed record UploadProctoringChunkResponseDto(
    int ChunkIndex,
    string MediaType,
    string BlobKey,
    long SizeBytes,
    bool Stored);

/// <summary>
/// Uploads a numbered MediaRecorder WebM chunk for an active contest participant.
/// Proctoring blobs under <c>proctoring/{contestId}/{participantId}/</c> are intended
/// for a 30-day retention policy configured via private container lifecycle rules.
/// </summary>
public sealed record UploadProctoringChunkCommand(
    string Slug,
    int ChunkIndex,
    string? MediaType,
    Guid? ContestId,
    string? InviteKey,
    Stream? FileStream,
    long FileLength,
    string? ContentType) : IRequest<ErrorOr<UploadProctoringChunkResponseDto>>;

public sealed class UploadProctoringChunkHandler : IRequestHandler<UploadProctoringChunkCommand, ErrorOr<UploadProctoringChunkResponseDto>>
{
    private const string RequiredContentType = "video/webm";
    private const int MinMaxChunkIndex = 120;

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

    public UploadProctoringChunkHandler(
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

    public async Task<ErrorOr<UploadProctoringChunkResponseDto>> Handle(
        UploadProctoringChunkCommand request,
        CancellationToken cancellationToken)
    {
        if (request.ChunkIndex < 0)
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidChunkIndex,
                _localizer[ErrorCodes.Contest.InvalidChunkIndex]);
        }

        if (request.FileStream is null || request.FileLength <= 0)
        {
            return Error.Validation(
                ErrorCodes.Contest.ProctoringChunkRequired,
                _localizer[ErrorCodes.Contest.ProctoringChunkRequired]);
        }

        var baseContentType = request.ContentType?.Split(';')[0].Trim();
        if (!string.IsNullOrWhiteSpace(baseContentType) &&
            !string.Equals(baseContentType, RequiredContentType, StringComparison.OrdinalIgnoreCase))
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidProctoringMediaContentType,
                _localizer[ErrorCodes.Contest.InvalidProctoringMediaContentType]);
        }

        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
            _contests,
            _participants,
            _users,
            _learners,
            _invitations,
            _localizer,
            _userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: true,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var (contest, participant) = accessResult.Value;
        var graceMinutes = ContestStatusRules.GetGraceMinutes(contest.GracePeriodEnabled);
        var maxDurationSeconds = Math.Max(1, contest.DurationMinutes + graceMinutes) * 60;
        var maxChunkIndex = Math.Max(MinMaxChunkIndex, maxDurationSeconds);
        if (request.ChunkIndex > maxChunkIndex)
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidChunkIndex,
                _localizer[ErrorCodes.Contest.InvalidChunkIndex]);
        }

        var rawMediaType = request.MediaType?.Trim().ToLowerInvariant() ?? "camera";
        var mediaType = AllowedMediaTypes.Contains(rawMediaType) ? rawMediaType : "camera";
        var blobKey = $"proctoring/{contest.Id}/{participant.Id}/{mediaType}/chunk-{request.ChunkIndex:D6}.webm";

        if (!_blobStorage.IsConfigured)
        {
            // No-op when blob storage is not configured so App Service temp disk is never written.
            return new UploadProctoringChunkResponseDto(
                request.ChunkIndex,
                mediaType,
                blobKey,
                request.FileLength,
                Stored: false);
        }

        await _blobStorage.UploadAsync(
            _privateContainer,
            blobKey,
            request.FileStream,
            RequiredContentType,
            cancellationToken);

        return new UploadProctoringChunkResponseDto(
            request.ChunkIndex,
            mediaType,
            blobKey,
            request.FileLength,
            Stored: true);
    }
}
