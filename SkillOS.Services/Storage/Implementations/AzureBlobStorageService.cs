using System.Collections.Concurrent;
using Azure;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Azure.Storage.Sas;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Services.Storage.Models;

namespace SkillOS.Services.Storage.Implementations;

public class AzureBlobStorageService : IBlobStorageService
{
    /// <summary>Cached: BlobServiceClient owns an HTTP pipeline and this class is scoped.</summary>
    private static readonly ConcurrentDictionary<string, BlobServiceClient> Clients = new();

    private readonly StorageOptions _options;

    public AzureBlobStorageService(AppConfiguration configuration)
    {
        _options = configuration.Storage;
    }

    public bool IsConfigured => _options.IsConfigured;

    public async Task<Uri> UploadAsync(
        string container,
        string blobKey,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(content);

        var containerClient = GetServiceClient().GetBlobContainerClient(container);
        await containerClient.CreateIfNotExistsAsync(cancellationToken: cancellationToken);

        var blob = containerClient.GetBlobClient(blobKey);
        await blob.UploadAsync(
            content,
            new BlobUploadOptions
            {
                HttpHeaders = new BlobHttpHeaders { ContentType = contentType },
            },
            cancellationToken);

        return blob.Uri;
    }

    public BlobSasResult GenerateUploadSasUrl(string container, string blobKey)
    {
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(_options.UploadSasTtlMinutes);
        var sasBuilder = NewSasBuilder(container, blobKey, expiresAt);
        sasBuilder.SetPermissions(BlobSasPermissions.Write | BlobSasPermissions.Create);

        var url = GetBlobClient(container, blobKey).GenerateSasUri(sasBuilder);
        return new BlobSasResult(url, expiresAt);
    }

    public BlobSasResult GenerateReadSasUrl(string container, string blobKey, string? downloadFileName = null)
    {
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(_options.DownloadSasTtlMinutes);
        var sasBuilder = NewSasBuilder(container, blobKey, expiresAt);
        sasBuilder.SetPermissions(BlobSasPermissions.Read);

        if (!string.IsNullOrWhiteSpace(downloadFileName))
        {
            var rawName = Path.GetFileName(downloadFileName).Trim();
            var asciiSafe = new string(rawName
                .Where(c => c >= 0x20 && c < 0x7F && c != '"' && c != ';' && c != '\\')
                .ToArray())
                .Trim();
            var utf8Safe = new string(rawName
                .Where(c => !char.IsControl(c) && c != '"' && c != ';' && c != '\\')
                .ToArray())
                .Trim();

            if (!string.IsNullOrEmpty(utf8Safe))
            {
                var fallback = string.IsNullOrEmpty(asciiSafe) ? "download" : asciiSafe;
                sasBuilder.ContentDisposition = asciiSafe == utf8Safe
                    ? $"attachment; filename=\"{fallback}\""
                    : $"attachment; filename=\"{fallback}\"; filename*=UTF-8''{Uri.EscapeDataString(utf8Safe)}";
            }
        }

        var url = GetBlobClient(container, blobKey).GenerateSasUri(sasBuilder);
        return new BlobSasResult(url, expiresAt);
    }

    public async Task<BlobPropertiesResult?> GetPropertiesAsync(
        string container, string blobKey, CancellationToken cancellationToken = default)
    {
        try
        {
            var response = await GetBlobClient(container, blobKey)
                .GetPropertiesAsync(cancellationToken: cancellationToken);
            return new BlobPropertiesResult(response.Value.ContentLength, response.Value.ContentType);
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            return null;
        }
    }

    public async Task DeleteAsync(string container, string blobKey, CancellationToken cancellationToken = default)
    {
        await GetBlobClient(container, blobKey)
            .DeleteIfExistsAsync(DeleteSnapshotsOption.IncludeSnapshots, cancellationToken: cancellationToken);
    }

    public Uri GetPublicUrl(string container, string blobKey) => GetBlobClient(container, blobKey).Uri;

    private BlobClient GetBlobClient(string container, string blobKey) =>
        GetServiceClient().GetBlobContainerClient(container).GetBlobClient(blobKey);

    private BlobServiceClient GetServiceClient()
    {
        if (!IsConfigured)
        {
            // Explicit error instead of the SDK's opaque connection-string failure.
            throw new InvalidOperationException("Blob storage is not configured. Set Storage:ConnectionString.");
        }

        return Clients.GetOrAdd(_options.ConnectionString!, static cs => new BlobServiceClient(cs));
    }

    private static BlobSasBuilder NewSasBuilder(string container, string blobKey, DateTimeOffset expiresAt) => new()
    {
        BlobContainerName = container,
        BlobName = blobKey,
        Resource = "b",
        // Clock-skew allowance.
        StartsOn = DateTimeOffset.UtcNow.AddMinutes(-5),
        ExpiresOn = expiresAt,
    };
}
