using SkillOS.Domain.Enum;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

internal static class CourseBlobUrlHelper
{
    private const string LegacyPrivateContainer = "courses";

    public static (string Container, string BlobKey)? TryExtractBlobLocation(
        IBlobStorageService blobStorage,
        string publicContainer,
        string rawUrl)
    {
        var trimmed = rawUrl.Trim();
        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            var probeUri = blobStorage.GetPublicUrl(publicContainer, "probe");
            if (!string.Equals(uri.Host, probeUri.Host, StringComparison.OrdinalIgnoreCase))
                return null;

            var accountPrefix = GetAccountPrefix(probeUri.AbsolutePath, publicContainer);
            foreach (var container in new[] { publicContainer, LegacyPrivateContainer })
            {
                var prefix = $"{accountPrefix}{container}/";
                if (uri.AbsolutePath.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                {
                    var blobKey = Uri.UnescapeDataString(uri.AbsolutePath[prefix.Length..]);
                    if (!string.IsNullOrWhiteSpace(blobKey))
                        return (container, blobKey);
                }
            }

            return null;
        }

        if (trimmed.StartsWith("/", StringComparison.Ordinal))
            return null;

        return (publicContainer, trimmed);
    }

    public static string? ResolveMediaUrl(
        IBlobStorageService blobStorage,
        string publicContainer,
        string? rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
            return rawUrl;

        var trimmed = rawUrl.Trim();
        if (!blobStorage.IsConfigured)
            return trimmed;

        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            // Backwards-compatibility: earlier uploads wrote to the private "courses" container.
            // Sign those reads with a short-lived read SAS so preview/playback/download works.
            var probeUri = blobStorage.GetPublicUrl(publicContainer, "probe");
            var accountPrefix = GetAccountPrefix(probeUri.AbsolutePath, publicContainer);
            var legacyPrivatePrefix = $"{accountPrefix}{LegacyPrivateContainer}/";

            if (string.Equals(uri.Host, probeUri.Host, StringComparison.OrdinalIgnoreCase) &&
                uri.AbsolutePath.StartsWith(legacyPrivatePrefix, StringComparison.OrdinalIgnoreCase))
            {
                var blobKey = Uri.UnescapeDataString(uri.AbsolutePath[legacyPrivatePrefix.Length..]);
                return blobStorage.GenerateReadSasUrl(LegacyPrivateContainer, blobKey).Url.ToString();
            }

            return trimmed;
        }

        if (trimmed.StartsWith("/", StringComparison.Ordinal))
            return trimmed;

        return blobStorage.GetPublicUrl(publicContainer, trimmed).ToString();
    }

    public static string? ResolveDownloadUrl(
        IBlobStorageService blobStorage,
        string publicContainer,
        string? rawUrl,
        AttachmentType resourceType,
        string? preferredTitle)
    {
        if (string.IsNullOrWhiteSpace(rawUrl) || resourceType == AttachmentType.ExternalUrl || !blobStorage.IsConfigured)
            return null;

        var location = TryExtractBlobLocation(blobStorage, publicContainer, rawUrl);
        if (location is null)
            return null;

        var blobFileName = Path.GetFileName(location.Value.BlobKey);
        var ext = Path.GetExtension(blobFileName);
        var downloadName = !string.IsNullOrWhiteSpace(preferredTitle)
            ? (!string.IsNullOrEmpty(ext) && !preferredTitle.EndsWith(ext, StringComparison.OrdinalIgnoreCase)
                ? $"{preferredTitle.Trim()}{ext}"
                : preferredTitle.Trim())
            : blobFileName;

        return blobStorage
            .GenerateReadSasUrl(location.Value.Container, location.Value.BlobKey, downloadName)
            .Url
            .ToString();
    }

    /// <summary>Strips transient SAS query parameters from Azure Blob URLs before storing in the database.</summary>
    public static string StripBlobSasQuery(string url)
    {
        if (Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
            !string.IsNullOrEmpty(uri.Query) &&
            (uri.Host.EndsWith(".blob.core.windows.net", StringComparison.OrdinalIgnoreCase) ||
             uri.Query.Contains("sig=", StringComparison.OrdinalIgnoreCase) && uri.Query.Contains("sv=", StringComparison.OrdinalIgnoreCase)))
        {
            return uri.GetLeftPart(UriPartial.Path);
        }

        return url;
    }

    private static string GetAccountPrefix(string probeAbsolutePath, string publicContainer)
    {
        var suffix = $"{publicContainer}/probe";
        if (probeAbsolutePath.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
        {
            return probeAbsolutePath[..^suffix.Length];
        }

        return "/";
    }
}
