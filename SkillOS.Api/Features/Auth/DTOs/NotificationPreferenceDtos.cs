namespace SkillOS.Api.Features.Auth.DTOs;

public sealed record NotificationPreferenceDefinition(string Key, string Title, string Hint);

public static class NotificationPreferenceKeys
{
    public static readonly IReadOnlyList<NotificationPreferenceDefinition> Definitions =
    [
        new("deadline_reminders", "Deadline reminders", "48 and 4 hours before a lab or assignment is due"),
        new("grades_feedback", "Grades and feedback", "When an instructor releases a grade"),
        new("course_announcements", "Course announcements", "Posts from your instructors"),
        new("contests", "Contests", "New contests and start reminders"),
        new("weekly_ai_insights", "Weekly AI insights", "A Monday summary of your progress and patterns"),
    ];

    public static readonly string[] All = Definitions.Select(d => d.Key).ToArray();
}

public sealed record NotificationPreferenceItemDto(
    string Key,
    bool EnableInApp,
    bool EnableEmail,
    string? Title = null,
    string? Hint = null);

public sealed record NotificationPreferencesResponse(
    IReadOnlyList<NotificationPreferenceItemDto> Items);
