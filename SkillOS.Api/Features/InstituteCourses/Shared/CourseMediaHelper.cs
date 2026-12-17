using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

public static class CourseMediaHelper
{
    public const string MediaBlobPrefix = "courses/media/";
    public const long MaxApiUploadBytes = 100L * 1024 * 1024; // 100 MB
    public const long MaxDirectUploadBytes = 100L * 1024 * 1024; // 100 MB

    private static readonly Dictionary<string, string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = "application/pdf",
        [".doc"] = "application/msword",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".ppt"] = "application/vnd.ms-powerpoint",
        [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        [".xls"] = "application/vnd.ms-excel",
        [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        [".csv"] = "text/csv",
        [".json"] = "application/json",
        [".xml"] = "application/xml",
        [".yaml"] = "text/yaml",
        [".yml"] = "text/yaml",
        [".md"] = "text/markdown",
        [".sql"] = "text/plain",
        [".txt"] = "text/plain",
        [".css"] = "text/css",
        [".py"] = "text/x-python",
        [".ipynb"] = "application/x-ipynb+json",
        [".js"] = "text/javascript",
        [".jsx"] = "text/javascript",
        [".ts"] = "text/typescript",
        [".tsx"] = "text/typescript",
        [".cs"] = "text/plain",
        [".java"] = "text/x-java-source",
        [".cpp"] = "text/x-c++src",
        [".c"] = "text/x-csrc",
        [".go"] = "text/plain",
        [".rs"] = "text/plain",
        [".zip"] = "application/zip",
        [".tar"] = "application/x-tar",
        [".gz"] = "application/gzip",
        [".7z"] = "application/x-7z-compressed",
        [".rar"] = "application/vnd.rar",
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".mkv"] = "video/x-matroska",
        [".avi"] = "video/x-msvideo",
        [".mp3"] = "audio/mpeg",
        [".wav"] = "audio/wav",
        [".m4a"] = "audio/mp4",
        [".ogg"] = "audio/ogg",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".webp"] = "image/webp",
        [".gif"] = "image/gif"
    };

    private static readonly Dictionary<string, string> AllowedPublicCatalogContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".webp"] = "image/webp"
    };

    public static bool TryGetAllowedContentType(string fileName, out string contentType)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        return AllowedContentTypes.TryGetValue(ext, out contentType!);
    }

    public static bool TryGetAllowedPublicCatalogContentType(string fileName, out string contentType)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        return AllowedPublicCatalogContentTypes.TryGetValue(ext, out contentType!);
    }

    private static readonly HashSet<string> VideoExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".mp4", ".webm", ".mov", ".mkv", ".avi"
    };

    public static string GetUrlExtension(string urlOrFileName)
    {
        if (string.IsNullOrWhiteSpace(urlOrFileName))
            return string.Empty;

        var trimmed = urlOrFileName.Trim();
        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
            return Path.GetExtension(uri.AbsolutePath).ToLowerInvariant();

        var pathOnly = trimmed.Split('?', '#')[0];
        return Path.GetExtension(pathOnly).ToLowerInvariant();
    }

    public static bool IsValidResourceUrlForType(string url, AttachmentType resourceType)
    {
        var ext = GetUrlExtension(url);
        if (resourceType == AttachmentType.Video)
            return !string.IsNullOrEmpty(ext) && VideoExtensions.Contains(ext);

        if (resourceType == AttachmentType.File)
            return !VideoExtensions.Contains(ext);

        return true;
    }

    public static string BuildBlobKey(string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var uniqueId = Guid.NewGuid().ToString("N");
        var sanitizedOriginalName = Path.GetFileNameWithoutExtension(fileName)
            .Replace(" ", "_")
            .Replace("-", "_");

        return $"{MediaBlobPrefix}{uniqueId}_{sanitizedOriginalName}{ext}";
    }
}
