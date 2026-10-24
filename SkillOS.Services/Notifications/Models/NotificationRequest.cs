using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// "Tell this person about this, on these channels." The only thing a caller has to build.
///
/// Note what is absent: no subject, no body, no HTML, no per-channel wording. A caller names a
/// template and supplies values; deciding what each channel says is the template service's job.
/// That separation is the entire point of the hub — a feature that wants to notify someone should
/// not need to know that email takes HTML and SMS is capped at 160 characters.
/// </summary>
public class NotificationRequest
{
    public Guid UserId { get; set; }

    /// <summary>
    /// Which channels to attempt. This is a request, not a guarantee: the orchestrator drops
    /// channels the template has no body for, that the user has opted out of, or that are not
    /// configured — and reports each as its own result rather than failing the send.
    /// </summary>
    public NotificationChannelFlags Channels { get; set; } = NotificationChannelFlags.DigitalOnly;

    /// <summary>The <c>NotificationTemplate.TemplateKey</c> to render.</summary>
    public string TemplateKey { get; set; } = string.Empty;

    /// <summary>
    /// The values the template's placeholders resolve against — <c>{{ learnerName }}</c> reads
    /// <c>Placeholders["learnerName"]</c>.
    ///
    /// <c>object</c> rather than <c>string</c>: Liquid formats a <c>DateTime</c> or a
    /// <c>decimal</c> better than a caller can, and stringifying at the call site means every
    /// caller re-decides how a date should look. Pass the value; let the template present it.
    /// </summary>
    public Dictionary<string, object> Placeholders { get; set; } = new();

    /// <summary>
    /// Structured payload stored with the notification — where clicking it should go, and any ids
    /// the destination screen needs. Not rendered into any message.
    /// </summary>
    public Dictionary<string, string>? Data { get; set; }

    public NotificationPriority Priority { get; set; } = NotificationPriority.Normal;

    /// <summary>
    /// Resolved from <see cref="UserId"/> when null, which is the normal case. Supply it only when
    /// the destination genuinely differs from the user's record — a change-of-address confirmation
    /// has to go to the OLD address, and looking it up would send it to the new one.
    /// </summary>
    public RecipientInfo? Recipient { get; set; }

    /// <summary>Ties the send to the request that caused it. Generated when null.</summary>
    public string? CorrelationId { get; set; }
}
