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
        [".txt"] = "text/plain",
        [".zip"] = "application/zip",
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".mkv"] = "video/x-matroska",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg"
    };

    private static readonly Dictionary<string, string> AllowedPublicCatalogContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg"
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
