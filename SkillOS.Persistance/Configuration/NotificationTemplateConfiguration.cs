using SkillOS.Domain.Notification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class NotificationTemplateConfiguration : IEntityTypeConfiguration<NotificationTemplate>
{
    public void Configure(EntityTypeBuilder<NotificationTemplate> builder)
    {
        builder.Property(x => x.TemplateKey).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Name).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.Category).HasMaxLength(100);

        // Subject and the short bodies are capped; the email body is not. An SMS that exceeds its
        // segment is a cost problem the operator will tell you about, but an email body has no
        // meaningful ceiling and a max length there only ever truncates a legitimate template.
        builder.Property(x => x.EmailSubject).HasMaxLength(300);
        builder.Property(x => x.SmsBody).HasMaxLength(1000);
        builder.Property(x => x.WhatsAppBody).HasMaxLength(4096);
        builder.Property(x => x.InAppTitle).HasMaxLength(200);
        builder.Property(x => x.InAppBody).HasMaxLength(1000);
        builder.Property(x => x.InAppIcon).HasMaxLength(50);
        builder.Property(x => x.PushTitle).HasMaxLength(200);
        builder.Property(x => x.PushBody).HasMaxLength(500);

        builder.Property(x => x.SmsProviderTemplateId).HasMaxLength(100);
        builder.Property(x => x.WhatsAppProviderTemplateId).HasMaxLength(100);

        builder.Property(x => x.Placeholders).HasColumnType("jsonb");

        // A template key is how every caller refers to a template, so two rows sharing one is not a
        // duplicate — it is an ambiguity that resolves differently depending on row order. The
        // filter scopes the constraint to live rows: soft-deleting a template must not stop you
        // creating a replacement under the same key.
        builder.HasIndex(x => x.TemplateKey)
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => x.Category);

        SeedVerificationTemplate(builder);
    }

    /// <summary>
    /// The one template that ships in a migration rather than being added by an operator.
    ///
    /// Everything else about this table is built so templates are data somebody edits without a
    /// deploy — and this one is still seeded, because registration cannot work without it. A fresh
    /// database with no templates means every signup gets as far as "we sent you a code" and no
    /// code exists. That is a broken checkout, not a configuration choice.
    ///
    /// SMS carries a body too, even though the SMS channel is switched off and nothing renders it
    /// today. It costs one string now, and it is what the operator has to submit for DLT approval
    /// before phone verification can ever go live — writing it here is the difference between
    /// "turn the channel on" and "turn the channel on, then write and register a template".
    /// </summary>
    private static void SeedVerificationTemplate(EntityTypeBuilder<NotificationTemplate> builder)
    {
        builder.HasData(new NotificationTemplate
        {
            Id = 1,
            TemplateKey = NotificationTemplateKeys.AccountVerificationCode,
            Name = "Account verification code",
            Description = "The one-time code that proves an email address or phone number at registration.",
            Category = "Account",

            EmailSubject = "{{ code }} is your SkillOS verification code",

            // Normalized to LF, and this is NOT cosmetic. A raw string literal takes its newlines
            // from the source file, so on a Windows checkout with core.autocrlf the compiled string
            // holds \r\n while the migration snapshot — scaffolded on LF — holds \n. EF sees two
            // different seed values, reports PendingModelChangesWarning, and `Database.Migrate()`
            // throws at startup: the API refuses to boot on a clean tree with nothing to migrate.
            // Normalizing here makes the model independent of how git checked the file out.
            EmailBody = VerificationEmailBody.ReplaceLineEndings("\n"),

            SmsBody = "{{ code }} is your SkillOS verification code. It expires in {{ expiryMinutes }} minutes. Do not share it with anyone.",
            IsSmsApproved = false,

            // Placeholders is left null, and not by choice: EF Core's migration scaffolder cannot
            // emit a C# literal for a jsonb-mapped POCO list, so setting it here fails
            // `migrations add` outright with "Cannot scaffold C# literals of type
            // TemplatePlaceholder". Nothing reads the column yet — it is metadata for the template
            // editor that does not exist — so the two this template takes are documented here
            // instead: `code` (the six digits) and `expiryMinutes` (how long it lasts). Fill the
            // column in alongside that editor, from the editor.

            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false,
        });
    }

    /// <summary>
    /// Where the logo is served from.
    ///
    /// A public blob, because a mail client cannot read the web app's <c>/public</c> folder: an
    /// <c>&lt;img&gt;</c> in an email needs an absolute, unauthenticated URL that still resolves
    /// years after the mail was sent. Inlining it as a <c>data:</c> URI is the obvious alternative
    /// and is worse — Gmail strips those from <c>&lt;img&gt;</c>, and clients that keep them count
    /// the base64 against the 102KB body limit that makes Gmail clip the rest of the message.
    ///
    /// Hard-coded rather than configured. The name is deterministic
    /// (<c>st&lt;workload&gt;&lt;env&gt;&lt;region&gt;</c>, see infra/modules/storage.bicep), the
    /// file is a public logo, and a template is a database row an operator edits — a value threaded
    /// through configuration into a row that can be edited anyway is a second source of truth for
    /// the same string. `infra`'s <c>brandAssetsUrl</c> output exists to check it against.
    /// </summary>
    private const string BrandAssetsUrl = "https://stskillosprodcin.blob.core.windows.net/brand";

    /// <summary>
    /// Self-contained HTML: table layout, inline styles, no stylesheet. Email clients strip
    /// &lt;style&gt; blocks, so anything relying on one renders in a browser preview and falls apart
    /// in Outlook — and a verification mail that arrives as a broken box is a signup that does not
    /// complete.
    ///
    /// The palette is the app's, sampled from the same artwork as globals.css: #0340E9 brand blue,
    /// #EEF2FF the tint behind the code, #F6F3F2 the warm off-white page. Arriving in the product's
    /// colours is most of what tells somebody this mail is the one they just asked for.
    ///
    /// **Every word survives the image being blocked.** Gmail and Outlook both suppress remote
    /// images for a sender you have never written to, which is every first-time registrant — so the
    /// logo carries alt text and nothing that matters, least of all the code, lives inside it.
    /// </summary>
    // THREE dollar signs, deliberately: in a $$$""" raw string an interpolation is {{{expr}}}, which
    // leaves Liquid's own {{ code }} and {{ expiryMinutes }} untouched. A single $ would try to
    // compile the Liquid tags as C# and a $$ would swallow them silently.
    private const string VerificationEmailBody = $$$"""
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">
                <!-- The brand bar. A 4px block of colour is the one flourish that survives every
                     client, needs no image, and is still there when images are blocked. -->
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background-color:#0340e9;">&nbsp;</td>
                </tr>
                <tr>
                  <td align="center" style="padding:32px 32px 0 32px;">
                    <!-- Sized in the tag as well as the style: Outlook ignores CSS width on an image,
                         and an unsized 598px logo would blow the 480px card apart. -->
                    <img src="{{{BrandAssetsUrl}}}/logo.png" alt="SkillOS" width="168" height="71"
                         style="display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;">Confirm your email address</td>
                </tr>
                <tr>
                  <td align="center" style="padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;">
                    Enter this code to finish creating your SkillOS account.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;">
                    <div style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#0340e9;background-color:#eef2ff;border-radius:12px;padding:16px 12px 16px 24px;">{{ code }}</div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;">
                    The code expires in {{ expiryMinutes }} minutes. If you did not ask to create an account, you can ignore this email — nothing has been created.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;">
                    <div style="padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;">
                      SkillOS — Build skills through real work<br />
                      This is an automated message, so there is nobody at this address to reply to.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        """;

}
