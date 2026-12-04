using SkillOS.Domain.Enum;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

internal static class CourseBlobUrlHelper
{
    private const string LegacyPrivateContainer = "courses";

    public static (string Container, string BlobKey)? TryExtractBlobLocation(
        IBlobStorageService blobStorage,
        string publicContainer,
        string privateContainer,
        string rawUrl)
    {
        var trimmed = rawUrl.Trim();
        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            var probeUri = blobStorage.GetPublicUrl(publicContainer, "probe");
            if (!string.Equals(uri.Host, probeUri.Host, StringComparison.OrdinalIgnoreCase))
                return null;

            var accountPrefix = GetAccountPrefix(probeUri.AbsolutePath, publicContainer);
            foreach (var container in new[] { privateContainer, LegacyPrivateContainer, publicContainer })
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

        return (privateContainer, trimmed);
    }

    public static string? ResolveMediaUrl(
        IBlobStorageService blobStorage,
        string publicContainer,
        string privateContainer,
        string? rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
            return rawUrl;

        var trimmed = rawUrl.Trim();
        if (!blobStorage.IsConfigured)
            return trimmed;

        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            // Sign reads for both the configured private container and legacy "courses" uploads
            // so preview/playback/download works without exposing course media publicly.
            var probeUri = blobStorage.GetPublicUrl(publicContainer, "probe");
            if (string.Equals(uri.Host, probeUri.Host, StringComparison.OrdinalIgnoreCase))
            {
                var accountPrefix = GetAccountPrefix(probeUri.AbsolutePath, publicContainer);
                foreach (var container in new[] { privateContainer, LegacyPrivateContainer, publicContainer })
                {
                    var containerPrefix = $"{accountPrefix}{container}/";
                    if (uri.AbsolutePath.StartsWith(containerPrefix, StringComparison.OrdinalIgnoreCase))
                    {
                        var blobKey = Uri.UnescapeDataString(uri.AbsolutePath[containerPrefix.Length..]);
                        return blobStorage.GenerateReadSasUrl(container, blobKey).Url.ToString();
                    }
                }
            }

            return trimmed;
        }

        if (trimmed.StartsWith("/", StringComparison.Ordinal))
            return trimmed;

        return blobStorage.GenerateReadSasUrl(privateContainer, trimmed).Url.ToString();
    }

    public static string? ResolveDownloadUrl(
        IBlobStorageService blobStorage,
        string publicContainer,
        string privateContainer,
        string? rawUrl,
        AttachmentType resourceType,
        string? preferredTitle)
    {
        if (string.IsNullOrWhiteSpace(rawUrl) || resourceType == AttachmentType.ExternalUrl || !blobStorage.IsConfigured)
            return null;

        var location = TryExtractBlobLocation(blobStorage, publicContainer, privateContainer, rawUrl);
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

    /// <summary>Strips transient SAS query parameters from our own Azure Blob URLs before storing in the database.</summary>
    public static string StripBlobSasQuery(
        IBlobStorageService blobStorage,
        string publicContainer,
        string url,
        AttachmentType? resourceType = null)
    {
        if (resourceType == AttachmentType.ExternalUrl || !blobStorage.IsConfigured)
            return url;

        if (Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
            !string.IsNullOrEmpty(uri.Query))
        {
            var probeHost = blobStorage.GetPublicUrl(publicContainer, "probe").Host;
            if (string.Equals(uri.Host, probeHost, StringComparison.OrdinalIgnoreCase))
            {
                return uri.GetLeftPart(UriPartial.Path);
            }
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
