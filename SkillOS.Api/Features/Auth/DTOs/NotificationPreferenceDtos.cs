using SkillOS.Domain.Notification;

namespace SkillOS.Api.Features.Auth.DTOs;

public sealed record NotificationPreferenceDefinition(
    string Key,
    string Title,
    string Hint,
    bool IsAvailable = false);

public static class NotificationPreferenceKeys
{
    public static readonly IReadOnlyList<NotificationPreferenceDefinition> Definitions =
    [
        new(NotificationTemplateKeys.DeadlineReminders, "Deadline reminders", "48 and 4 hours before a lab or assignment is due"),
        new(NotificationTemplateKeys.GradesFeedback, "Grades and feedback", "When an instructor releases a grade"),
        new(NotificationTemplateKeys.CourseAnnouncements, "Course announcements", "Posts from your instructors"),
        new(NotificationTemplateKeys.Contests, "Contests", "New contests and start reminders"),
        new(NotificationTemplateKeys.WeeklyAiInsights, "Weekly AI insights", "A Monday summary of your progress and patterns"),
    ];

    public static readonly string[] All = Definitions.Select(d => d.Key).ToArray();
}

public sealed record NotificationPreferenceItemDto(
    string Key,
    bool EnableInApp,
    bool EnableEmail,
    string? Title = null,
    string? Hint = null,
    bool IsAvailable = false);

public sealed record NotificationPreferencesResponse(
    IReadOnlyList<NotificationPreferenceItemDto> Items);
