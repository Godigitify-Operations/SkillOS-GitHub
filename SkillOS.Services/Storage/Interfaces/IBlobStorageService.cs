using SkillOS.Services.Storage.Models;

namespace SkillOS.Services.Storage.Interfaces;

/// <summary>
/// The only class in the storage stack that knows which vendor holds the bytes — Azure Blob
/// Storage today. Feature handlers depend on this interface rather than the Azure SDK directly.
/// </summary>
public interface IBlobStorageService
{
    /// <summary>
    /// Whether the connection string required by storage operations is configured.
    /// </summary>
    bool IsConfigured { get; }

    /// <summary>
    /// Uploads content received by an API handler, such as an <c>IFormFile</c> stream, and returns
    /// the blob's unsigned URL. The handler remains responsible for validation and authorization.
    /// </summary>
    Task<Uri> UploadAsync(
        string container,
        string blobKey,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// A short-lived SAS URL the browser can <c>PUT</c> the file to directly — write/create only,
    /// scoped to this one blob key.
    /// </summary>
    BlobSasResult GenerateUploadSasUrl(string container, string blobKey);

    /// <summary>A short-lived SAS URL that can read one private blob.</summary>
    BlobSasResult GenerateReadSasUrl(string container, string blobKey);

    /// <summary>
    /// The blob's size and content type, or null when the blob does not exist.
    /// </summary>
    Task<BlobPropertiesResult?> GetPropertiesAsync(string container, string blobKey, CancellationToken cancellationToken = default);

    /// <summary>Removes the blob. A no-op, not an error, if it is already gone.</summary>
    Task DeleteAsync(string container, string blobKey, CancellationToken cancellationToken = default);

    /// <summary>The plain, unsigned URL for a blob in a container configured for public access.</summary>
    Uri GetPublicUrl(string container, string blobKey);
}
