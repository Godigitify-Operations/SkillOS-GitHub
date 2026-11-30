using System;
using Ganss.Xss;

namespace SkillOS.Api.Shared.Sanitizer;

public static class HtmlContentSanitizer
{
    private static readonly Lazy<HtmlSanitizer> LazySanitizer = new(CreateSanitizer);

    public static string Sanitize(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
        {
            return string.Empty;
        }

        return LazySanitizer.Value.Sanitize(html.Trim());
    }

    private static HtmlSanitizer CreateSanitizer()
    {
        var sanitizer = new HtmlSanitizer();

        // Allowed custom tags beyond defaults
        sanitizer.AllowedTags.Add("div");
        sanitizer.AllowedTags.Add("span");
        sanitizer.AllowedTags.Add("iframe");

        // Allowed attributes
        sanitizer.AllowedAttributes.Add("data-callout");
        sanitizer.AllowedAttributes.Add("class");
        sanitizer.AllowedAttributes.Add("target");
        sanitizer.AllowedAttributes.Add("rel");
        sanitizer.AllowedAttributes.Add("width");
        sanitizer.AllowedAttributes.Add("height");
        sanitizer.AllowedAttributes.Add("frameborder");
        sanitizer.AllowedAttributes.Add("allowfullscreen");
        sanitizer.AllowedAttributes.Add("loading");

        // Restrict iframe URLs only to YouTube and Vimeo embed URLs
        sanitizer.FilterUrl += (sender, args) =>
        {
            if (args.Tag?.TagName?.Equals("iframe", StringComparison.OrdinalIgnoreCase) == true)
            {
                var url = args.OriginalUrl?.Trim();
                if (url == null || (!url.StartsWith("https://www.youtube.com/embed/", StringComparison.OrdinalIgnoreCase) &&
                                    !url.StartsWith("https://player.vimeo.com/video/", StringComparison.OrdinalIgnoreCase)))
                {
                    args.SanitizedUrl = null;
                }
            }
        };

        return sanitizer;
    }
}
