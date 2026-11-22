using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// Renders a Liquid template. Liquid rather than Razor because a Liquid template is data: it can't
/// run code, so templates can live in the database and be edited without a deploy.
/// </summary>
public interface ILiquidRenderer
{
    /// <summary>Returns a failure rather than throwing. A null or empty template is a failure.</summary>
    Task<RenderedTemplate> RenderAsync(
        string? template,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default);

    IReadOnlyCollection<string> ExtractPlaceholders(string? template);
}
