using SkillOS.Services.Storage.Models;

namespace SkillOS.Services.Storage.Interfaces;

/// <summary>Blob storage boundary; handlers depend on this, not the Azure SDK.</summary>
public interface IBlobStorageService
{
    bool IsConfigured { get; }

    /// <summary>Uploads a stream and returns the unsigned URL. Validation and authorization are the caller's job.</summary>
    Task<Uri> UploadAsync(
        string container,
        string blobKey,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default);

    /// <summary>Short-lived write/create SAS for one blob key, for a direct browser PUT.</summary>
    BlobSasResult GenerateUploadSasUrl(string container, string blobKey);

    BlobSasResult GenerateReadSasUrl(string container, string blobKey, string? downloadFileName = null);

    /// <summary>Null when the blob doesn't exist.</summary>
    Task<BlobPropertiesResult?> GetPropertiesAsync(string container, string blobKey, CancellationToken cancellationToken = default);

    /// <summary>No-op if already gone.</summary>
    Task DeleteAsync(string container, string blobKey, CancellationToken cancellationToken = default);

    Uri GetPublicUrl(string container, string blobKey);
}
