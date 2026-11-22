namespace SkillOS.Services.Notifications.Models;

/// <summary>One channel's rendered content, or the render failure.</summary>
public class RenderedTemplate
{
    public bool IsSuccess { get; init; }

    public string? Content { get; init; }

    public string? Subject { get; init; }
    public string? Title { get; init; }
    public string? ErrorMessage { get; init; }

    public static RenderedTemplate Success(string content, string? subject = null, string? title = null) =>
        new() { IsSuccess = true, Content = content, Subject = subject, Title = title };

    public static RenderedTemplate Failure(string errorMessage) =>
        new() { IsSuccess = false, ErrorMessage = errorMessage };
}
