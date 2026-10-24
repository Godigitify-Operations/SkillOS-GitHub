using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// Renders one Liquid template against one set of values. The whole templating surface, for every
/// channel.
///
/// GradPilot had two engines behind two interfaces: RazorLight for email HTML, and a regex over
/// <c>{{key}}</c> for SMS, WhatsApp and in-app. That cost more than the duplication suggests — the
/// same placeholder behaved differently depending on which channel it appeared in, only email could
/// use a condition or a loop, and whoever wrote a template had to know which of the two dialects
/// they were writing. Liquid's own syntax IS <c>{{ key }}</c>, so the short bodies read exactly as
/// they did before while every channel gains <c>{% if %}</c>, <c>{% for %}</c> and filters.
///
/// Liquid rather than Razor for the reason that actually matters: a Liquid template is DATA. It
/// cannot call into the application, reach the filesystem, or run arbitrary code — so templates can
/// live in a database row and be edited by whoever writes the copy. A Razor template is compiled
/// C#: it has to be a file on disk, changing one is a deploy, and anyone who can edit one has code
/// execution on the server. For content that non-developers should own, that is the whole argument.
/// </summary>
public interface ILiquidRenderer
{
    /// <summary>
    /// Renders, returning a failure rather than throwing when the template is bad.
    ///
    /// A null or empty template is a failure, not an empty string. It means the caller asked for a
    /// channel this template has nothing to say on, and a blank message is worse than no message.
    /// </summary>
    Task<RenderedTemplate> RenderAsync(
        string? template,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// The placeholder names a template reads — for validating a send before it goes out, and for
    /// showing a template's inputs in an editor.
    /// </summary>
    IReadOnlyCollection<string> ExtractPlaceholders(string? template);
}
