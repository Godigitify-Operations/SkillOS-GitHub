namespace SkillOS.Domain.Notification;

/// <summary>
/// One value a template expects to be given, declared so it can be checked before sending rather
/// than discovered as a hole in a message somebody already received.
///
/// Stored as jsonb on <see cref="NotificationTemplate"/> — a real list, not a serialized string,
/// because Npgsql maps POCOs to jsonb directly (see <c>EnableDynamicJson</c> in Program.cs).
/// </summary>
public class TemplatePlaceholder
{
    /// <summary>The name inside the braces: <c>{{ learnerName }}</c> → <c>learnerName</c>.</summary>
    public string Key { get; set; } = string.Empty;

    /// <summary>Shown to whoever edits the template, so they know what will be substituted.</summary>
    public string? Description { get; set; }

    /// <summary>
    /// Whether the send should be refused when this is missing.
    ///
    /// Optional placeholders render as empty rather than leaving the literal <c>{{ key }}</c> on
    /// screen — Liquid's own behaviour, and the right one: a blank looks like nothing, a stray
    /// <c>{{ key }}</c> looks like a bug to the person reading the message.
    /// </summary>
    public bool IsRequired { get; set; } = true;

    /// <summary>An example value, for previewing a template without inventing data.</summary>
    public string? SampleValue { get; set; }
}
