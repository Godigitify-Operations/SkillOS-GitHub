using System.Collections.Concurrent;
using Fluid;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Liquid (Fluid) renderer for every channel. Templates are data and can't reach the app; missing
/// values render empty. See NullEncoder below for why values aren't HTML-encoded.
/// </summary>
public partial class LiquidRenderer : ILiquidRenderer
{
    private readonly ILogger<LiquidRenderer> _logger;

    /// <summary>Parsed templates, keyed by template text, so an edit invalidates its own entry.</summary>
    private readonly ConcurrentDictionary<string, IFluidTemplate> _cache = new();

    private static readonly FluidParser Parser = new();

    private static readonly TemplateOptions Options = CreateOptions();

    public LiquidRenderer(ILogger<LiquidRenderer> logger)
    {
        _logger = logger;
    }

    private static TemplateOptions CreateOptions()
    {
        var options = new TemplateOptions
        {
            // Fallback culture; RenderAsync sets the recipient's culture per render.
            CultureInfo = System.Globalization.CultureInfo.GetCultureInfo("en-IN"),

            // Guard against runaway loops in hand-written templates.
            MaxRecursion = 8,
            MaxSteps = 100_000,
        };

        // Allows property access on our own DTOs. Never put domain entities in the value bag.
        options.MemberAccessStrategy = new UnsafeMemberAccessStrategy();

        return options;
    }

    public async Task<RenderedTemplate> RenderAsync(
        string? template,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(template))
        {
            return RenderedTemplate.Failure("Template is empty.");
        }

        try
        {
            var parsed = _cache.GetOrAdd(template, static text =>
            {
                if (!Parser.TryParse(text, out var result, out var error))
                {
                    // Thrown, not returned: GetOrAdd would cache the failure. Caught below.
                    throw new InvalidOperationException(error);
                }

                return result;
            });

            var context = new TemplateContext(Options);
            foreach (var (key, value) in values)
            {
                context.SetValue(key, value);
            }

            cancellationToken.ThrowIfCancellationRequested();

            // NullEncoder: HTML-encoding would break plain-text channels ("O&#39;Brien"), and templates and
            // values are ours. If a template ever renders user input, use `| escape` at that placeholder.
            var rendered = await parsed.RenderAsync(context, NullEncoder.Default);

            return RenderedTemplate.Success(rendered);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Liquid render failed. Template starts: {Snippet}", Snippet(template));
            return RenderedTemplate.Failure(ex.Message);
        }
    }

    public IReadOnlyCollection<string> ExtractPlaceholders(string? template)
    {
        if (string.IsNullOrWhiteSpace(template))
        {
            return [];
        }

        if (!Parser.TryParse(template, out _, out _))
        {
            return [];
        }

        // Fluid has no API to list identifiers, so this scans {{ }} text and takes each expression's
        // first identifier: `{{ user.name | upcase }}` reports `user`.
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (System.Text.RegularExpressions.Match match in OutputExpression().Matches(template))
        {
            var expression = match.Groups[1].Value.Trim();
            var identifier = new string(expression.TakeWhile(c => char.IsLetterOrDigit(c) || c == '_').ToArray());
            if (identifier.Length > 0)
            {
                names.Add(identifier);
            }
        }

        return names;
    }

    private static string Snippet(string template) =>
        template.Length <= 120 ? template : template[..120] + "…";

    [System.Text.RegularExpressions.GeneratedRegex(@"\{\{(.+?)\}\}", System.Text.RegularExpressions.RegexOptions.Singleline)]
    private static partial System.Text.RegularExpressions.Regex OutputExpression();
}
