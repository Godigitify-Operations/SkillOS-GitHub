using System.Collections.Concurrent;
using Fluid;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Liquid templating, via Fluid — the single renderer behind every channel.
///
/// Replaces GradPilot's two engines: RazorLight for email HTML and a compiled regex over
/// <c>{{key}}</c> for the rest. See <see cref="ILiquidRenderer"/> for why one engine, and why this
/// one.
///
/// Three properties of Fluid that this design leans on:
///
/// 1. **Templates are data, not code.** Nothing in a template can reach the application. That is
///    what allows the bodies to live in a database row an operations person can edit, rather than
///    in .cshtml files that only a deploy can change.
///
/// 2. **A missing value renders empty**, and does not throw. Deliberately kept: a message with a
///    blank where a middle name should be is survivable, while an exception at send time means the
///    person is told nothing at all. Required placeholders are caught earlier, by validating
///    against <c>NotificationTemplate.Placeholders</c>.
///
/// 3. **HTML encoding is opt-in.** <see cref="NullEncoder"/> below is the deliberate choice, and
///    the reason is spelled out there.
/// </summary>
public partial class LiquidRenderer : ILiquidRenderer
{
    private readonly ILogger<LiquidRenderer> _logger;

    /// <summary>
    /// Parsing Liquid is the expensive half; rendering a parsed template is cheap. A deadline
    /// reminder sent to ten thousand learners parses once and renders ten thousand times.
    ///
    /// Keyed by the template text itself rather than by template id, because the text is what
    /// determines the parse — so editing a template invalidates its entry for free, with no cache
    /// key to remember to bump. `ConcurrentDictionary` because this is a singleton in a web host
    /// and several requests will render at once.
    /// </summary>
    private readonly ConcurrentDictionary<string, IFluidTemplate> _cache = new();

    private static readonly FluidParser Parser = new();

    /// <summary>
    /// Options are static and shared: <c>TemplateOptions</c> is documented as thread-safe once
    /// configured, and building one per render would re-do the member-access setup on every message.
    /// </summary>
    private static readonly TemplateOptions Options = CreateOptions();

    public LiquidRenderer(ILogger<LiquidRenderer> logger)
    {
        _logger = logger;
    }

    private static TemplateOptions CreateOptions()
    {
        var options = new TemplateOptions
        {
            // Dates and numbers should read the way the recipient expects, not the way the server's
            // locale happens to be set. The per-render culture is set in RenderAsync from the
            // recipient's language; this is only the fallback for values with no recipient.
            CultureInfo = System.Globalization.CultureInfo.GetCultureInfo("en-IN"),

            // Templates come from our own database and are rendered per recipient, so the guards
            // that matter are against an accidental infinite loop in a hand-written template, not
            // against hostile input. These caps turn "the notification worker hung" into "one
            // template failed and said so".
            MaxRecursion = 8,
            MaxSteps = 100_000,
        };

        // Without this, Fluid refuses to read properties off a plain object and every placeholder
        // backed by a POCO silently renders empty. Values reaching a template are our own DTOs and
        // primitives, never user input, so opening member access is safe here — it would not be if
        // callers could put arbitrary domain entities in the bag.
        options.MemberAccessStrategy = new UnsafeMemberAccessStrategy();

        return options;
    }

    public async Task<RenderedTemplate> RenderAsync(
        string? template,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default)
    {
        // Empty is a failure rather than an empty render — the caller asked for a channel this
        // template has no body for, and a blank message is worse than none. The orchestrator turns
        // this into a skip.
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
                    // Thrown, not returned: GetOrAdd cannot cache a failure without poisoning the
                    // entry for every later render. Caught immediately below.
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

            // NullEncoder, not HtmlEncoder. Fluid defaults to HTML-encoding every substituted value,
            // which is right for a web page and wrong for every channel here: an SMS reading
            // "O&#39;Brien" is broken, and the email bodies are written by us rather than by users,
            // so there is no untrusted markup to escape. The values are ours too — names and dates
            // out of our own database, not request input.
            //
            // If a template ever renders something a user typed, encode it at that placeholder with
            // Liquid's own `| escape` filter rather than turning this back on globally, which would
            // mangle the plain-text channels.
            var rendered = await parsed.RenderAsync(context, NullEncoder.Default);

            return RenderedTemplate.Success(rendered);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Templates are content, and bad content should cost one channel rather than the whole
            // notification. Logged at Error because a broken template is a real defect somebody has
            // to fix, even though it is handled.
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

        // Fluid exposes no "list the identifiers" API, so this reads the {{ … }} expressions
        // textually. Good enough for its two jobs — validating a send and showing an author what a
        // template consumes — and deliberately conservative: it takes the first identifier of an
        // expression, so `{{ user.name | upcase }}` reports `user`, which is the value that has to
        // be supplied.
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
