using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// One event, every channel's wording for it, in one row.
///
/// This is the piece that makes "send it by email and show it in the app" a single call. A caller
/// names a <see cref="TemplateKey"/> and a set of channels; the template service picks the right
/// body for each and renders them from the same placeholder values. Nobody writes the same sentence
/// twice, and nobody can update the email and forget the SMS.
///
/// **Every body is Liquid**, including the short ones. GradPilot used two engines — Razor
/// (RazorLight) for email HTML and a regex over <c>{{key}}</c> for the rest — which meant the same
/// placeholder behaved differently depending on the channel, and only email could use a condition
/// or a loop. Liquid's own syntax IS <c>{{ key }}</c>, so the short bodies read exactly as before
/// while gaining <c>{% if %}</c>, and there is one engine to reason about instead of two.
///
/// An empty body for a channel is not an error — it means "this event does not go out that way".
/// The orchestrator reports it as an unavailable channel rather than sending a blank message.
/// </summary>
[Table("tbl_notification_templates")]
public class NotificationTemplate : AuditableIntBase
{
    /// <summary>
    /// The stable name callers use, e.g. <c>SCHOLARSHIP_DEADLINE_NEAR</c>. Unique, and never a
    /// display string — renaming a template must not change what code refers to it by.
    /// </summary>
    public string TemplateKey { get; set; } = string.Empty;

    /// <summary>Human-readable name, for whoever maintains templates.</summary>
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Grouping for the admin UI — "Deadlines", "Applications", "Account".</summary>
    public string? Category { get; set; }

    // ── Email ────────────────────────────────────────────────────────────────────────────────
    // Subject and body are both Liquid, and both live in the database rather than in .cshtml files
    // on disk as GradPilot had them. Files meant a template change was a deploy; a row means it is
    // an edit. It also means one migration carries the templates, instead of a set of loose files
    // that have to be copied into the image and can silently go missing.

    /// <summary>Liquid. Plain text — a subject line with markup in it is a bug in every client.</summary>
    public string? EmailSubject { get; set; }

    /// <summary>Liquid, producing HTML. The only channel where markup is meaningful.</summary>
    public string? EmailBody { get; set; }

    // ── SMS ──────────────────────────────────────────────────────────────────────────────────

    public string? SmsBody { get; set; }

    /// <summary>
    /// The provider's own approved template id. Indian regulation requires SMS templates to be
    /// pre-registered with the operator, so the body here has to match what was approved
    /// character for character — the provider rejects anything else. Ours is the copy we render
    /// for logs and previews; theirs is what actually goes out.
    /// </summary>
    public string? SmsProviderTemplateId { get; set; }

    /// <summary>False until the operator has approved it. The channel refuses to send otherwise.</summary>
    public bool IsSmsApproved { get; set; }

    // ── WhatsApp ─────────────────────────────────────────────────────────────────────────────

    public string? WhatsAppBody { get; set; }
    public string? WhatsAppProviderTemplateId { get; set; }
    public bool IsWhatsAppApproved { get; set; }

    // ── In-app ───────────────────────────────────────────────────────────────────────────────

    public string? InAppTitle { get; set; }
    public string? InAppBody { get; set; }

    /// <summary>Icon name the web app resolves — a lucide-react key, not a URL.</summary>
    public string? InAppIcon { get; set; }

    // ── Push ─────────────────────────────────────────────────────────────────────────────────

    public string? PushTitle { get; set; }
    public string? PushBody { get; set; }

    // ── Metadata ─────────────────────────────────────────────────────────────────────────────

    /// <summary>
    /// What this template expects to be given. jsonb, so it is queryable and editable rather than
    /// an opaque string. See <see cref="TemplatePlaceholder"/>.
    /// </summary>
    public List<TemplatePlaceholder>? Placeholders { get; set; }
}
