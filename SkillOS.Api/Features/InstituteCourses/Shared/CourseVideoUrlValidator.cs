namespace SkillOS.Api.Features.InstituteCourses.Shared;

internal static class CourseVideoUrlValidator
{
    private static readonly string[] VideoExtensions =
    [
        ".mp4", ".webm", ".mov", ".m4v", ".ogg", ".ogv", ".m3u8", ".mkv", ".avi",
    ];

    public static bool IsValidVideoSource(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return true;

        var trimmed = value.Trim();

        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
                return false;

            if (string.IsNullOrWhiteSpace(uri.Host))
                return false;

            return uri.Host.Contains('.') || uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase);
        }

        // Allow internal uploaded blob paths (e.g. "courses/{slug}/lectures/file.mp4")
        if (trimmed.Contains('/') && !trimmed.Contains(' '))
        {
            var pathWithoutQuery = trimmed.Split('?', '#')[0];
            return VideoExtensions.Any(ext => pathWithoutQuery.EndsWith(ext, StringComparison.OrdinalIgnoreCase))
                || trimmed.StartsWith("courses/", StringComparison.OrdinalIgnoreCase)
                || trimmed.StartsWith("media/", StringComparison.OrdinalIgnoreCase);
        }

        return false;
    }
}
