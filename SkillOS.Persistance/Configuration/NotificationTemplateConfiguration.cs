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

        // The email body is uncapped; a limit there only ever truncates a legitimate template.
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

        // Unique among live rows, so a soft-deleted template's key can be reused.
        builder.HasIndex(x => x.TemplateKey)
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => x.Category);

        SeedVerificationTemplate(builder);
        SeedStudentInvitationTemplate(builder);
        SeedMentorInvitationTemplate(builder);
        SeedInstituteAdminInvitationTemplate(builder);
    }

    /// <summary>
    /// The registration code template — seeded because signup cannot work without it. The SMS body
    /// is what the operator submits for DLT approval before phone verification can go live.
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

            EmailSubject = "{{ code }} is your Techlearns verification code",

            // Normalized to LF on purpose: with core.autocrlf the raw string holds \r\n while the
            // migration snapshot holds \n, EF reports PendingModelChangesWarning, and Migrate() throws
            // at startup.
            EmailBody = VerificationEmailBody.ReplaceLineEndings("\n"),

            SmsBody = "{{ code }} is your Techlearns verification code. It expires in {{ expiryMinutes }} minutes. Do not share it with anyone.",
            IsSmsApproved = false,

            // Placeholders stays null: the migration scaffolder can't emit a jsonb POCO list literal.
            // This template takes `code` and `expiryMinutes`.

            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false,
        });
    }

    /// <summary>
    /// Self-contained HTML — tables and inline styles, since mail clients strip &lt;style&gt;. Nothing that
    /// matters lives in the logo: first-time senders have remote images blocked.
    /// </summary>
    private const string VerificationEmailBody = """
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
                    <img src="{{ brandAssetsUrl }}/techlearns-logo.png" alt="Techlearns" width="168" height="42"
                         style="display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;">Confirm your email address</td>
                </tr>
                <tr>
                  <td align="center" style="padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;">
                    Enter this code to finish creating your Techlearns account.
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
                      Techlearns — Build skills through real work<br />
                      This is an automated message, so there is nobody at this address to reply to.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        """;

    private static void SeedStudentInvitationTemplate(EntityTypeBuilder<NotificationTemplate> builder)
    {
        builder.HasData(new NotificationTemplate
        {
            Id = 2,
            TemplateKey = NotificationTemplateKeys.StudentInvitation,
            Name = "Student institution invitation",
            Description = "The invitation email sent to students by institute admins with personalized activation link.",
            Category = "Institution",

            EmailSubject = "You have been invited to join {{ UniversityName }} on Techlearns",
            EmailBody = StudentInvitationEmailBody.ReplaceLineEndings("\n"),

            IsSmsApproved = false,
            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false,
        });
    }

    private const string StudentInvitationEmailBody = """
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background-color:#0340e9;">&nbsp;</td>
                </tr>
                <tr>
                  <td align="center" style="padding:32px 32px 0 32px;">
                    <img src="{{ brandAssetsUrl }}/techlearns-logo.png" alt="Techlearns" width="168" height="42"
                         style="display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;">You are invited to Techlearns!</td>
                </tr>
                <tr>
                  <td align="center" style="padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;">
                    Hello {{ StudentName }},<br />
                    You have been invited by <strong>{{ UniversityName }}</strong> to activate your student account.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;">
                    <a href="{{ ActivationLink }}" style="display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;">Activate Your Account</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;">
                    Or copy and paste this link into your browser:<br />
                    <span style="color:#0340e9;word-break:break-all;">{{ ActivationLink }}</span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;">
                    <div style="padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;">
                      Techlearns — Build skills through real work<br />
                      This is an automated message, so there is nobody at this address to reply to.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        """;

    private static void SeedMentorInvitationTemplate(EntityTypeBuilder<NotificationTemplate> builder)
    {
        builder.HasData(new NotificationTemplate
        {
            Id = 3,
            TemplateKey = NotificationTemplateKeys.MentorInvitation,
            Name = "Mentor institution invitation",
            Description = "The invitation email sent to mentors by institute admins with personalized activation link.",
            Category = "Institution",

            EmailSubject = "You have been invited as a Mentor to {{ UniversityName }} on Techlearns",
            EmailBody = MentorInvitationEmailBody.ReplaceLineEndings("\n"),

            IsSmsApproved = false,
            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false,
        });
    }

    private const string MentorInvitationEmailBody = """
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background-color:#0340e9;">&nbsp;</td>
                </tr>
                <tr>
                  <td align="center" style="padding:32px 32px 0 32px;">
                    <img src="{{ brandAssetsUrl }}/techlearns-logo.png" alt="Techlearns" width="168" height="42"
                         style="display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;">You are invited as a Mentor!</td>
                </tr>
                <tr>
                  <td align="center" style="padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;">
                    Hello {{ MentorName }},<br />
                    You have been invited by <strong>{{ UniversityName }}</strong> to mentor batch <strong>{{ BatchName }}</strong> on Techlearns.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;">
                    <a href="{{ ActivationLink }}" style="display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;">Accept Invitation &amp; Activate</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;">
                    Or copy and paste this link into your browser:<br />
                    <span style="color:#0340e9;word-break:break-all;">{{ ActivationLink }}</span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;">
                    <div style="padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;">
                      Techlearns — Build skills through real work<br />
                      This is an automated message, so there is nobody at this address to reply to.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        """;

    /// <summary>
    /// Sent by the super admin when onboarding an institute. Every value a person typed is piped
    /// through <c>escape</c>: the renderer runs with a null encoder (plain-text channels), so this
    /// template is where HTML-encoding has to happen.
    /// </summary>
    private static void SeedInstituteAdminInvitationTemplate(EntityTypeBuilder<NotificationTemplate> builder)
    {
        builder.HasData(new NotificationTemplate
        {
            Id = 4,
            TemplateKey = NotificationTemplateKeys.InstituteAdminInvitation,
            Name = "Institute admin invitation",
            Description = "Invites the person who will administer an institute, with a single-use activation link.",
            Category = "Institution",

            EmailSubject = "You're invited to run {{ UniversityName }} on SkillOS",
            EmailBody = InstituteAdminInvitationEmailBody.ReplaceLineEndings("\n"),

            IsSmsApproved = false,
            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false,
        });
    }

    private const string InstituteAdminInvitationEmailBody = """
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background-color:#0340e9;">&nbsp;</td>
                </tr>
                <tr>
                  <td align="center" style="padding:32px 32px 0 32px;">
                    <img src="{{ brandAssetsUrl }}/techlearns-logo.png" alt="Techlearns" width="168" height="42"
                         style="display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;">You're invited to run {{ UniversityName | escape }} on SkillOS</td>
                </tr>
                <tr>
                  <td align="center" style="padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;">
                    Hello {{ AdminName | escape }},<br />
                    You have been invited to administer <strong>{{ UniversityName | escape }}</strong> as its Institute Administrator.
                  </td>
                </tr>
                {% if PersonalNote != blank %}
                <tr>
                  <td style="padding:16px 32px 0 32px;">
                    <div style="background-color:#f3f6ff;border-radius:8px;padding:12px 16px;font-size:14px;line-height:22px;color:#1f2937;white-space:pre-line;">{{ PersonalNote | escape }}</div>
                  </td>
                </tr>
                {% endif %}
                <tr>
                  <td align="center" style="padding:24px 32px 0 32px;">
                    <a href="{{ ActivationLink }}" style="display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;">{% if ExistingAccount %}Sign in to SkillOS{% else %}Accept invitation{% endif %}</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;">
                    {% if ExistingAccount %}It has been added to your existing SkillOS account. Sign in as you usually do:{% else %}This link expires in {{ ExpiresInDays }} days. Or copy and paste it into your browser:{% endif %}<br />
                    <span style="color:#0340e9;word-break:break-all;">{{ ActivationLink }}</span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;">
                    <div style="padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;">
                      Techlearns — Build skills through real work<br />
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
