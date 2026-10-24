namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// One channel's content after Liquid has run.
///
/// A result type rather than a thrown exception, for the same reason as
/// <see cref="ChannelDeliveryResult"/>: a template with a syntax error should cost you that one
/// channel, not the whole notification.
/// </summary>
public class RenderedTemplate
{
    public bool IsSuccess { get; init; }

    /// <summary>The body. HTML for email, plain text for everything else.</summary>
    public string? Content { get; init; }

    public string? Subject { get; init; }
    public string? Title { get; init; }
    public string? ErrorMessage { get; init; }

    public static RenderedTemplate Success(string content, string? subject = null, string? title = null) =>
        new() { IsSuccess = true, Content = content, Subject = subject, Title = title };

    public static RenderedTemplate Failure(string errorMessage) =>
        new() { IsSuccess = false, ErrorMessage = errorMessage };
}
