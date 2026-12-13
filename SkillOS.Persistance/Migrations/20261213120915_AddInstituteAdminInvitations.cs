using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteAdminInvitations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "aliases",
                table: "tbl_universities",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "code",
                table: "tbl_universities",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "short_name",
                table: "tbl_universities",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "tbl_institute_admin_invitations",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    full_name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    phone = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    personal_note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    invitation_token_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    accepted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    invited_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_admin_invitations", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_admin_invitations_tbl_universities_university~",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_institute_admin_invitations_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_admin_invitations_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_notification_templates",
                columns: new[] { "id", "category", "created_at", "created_by", "description", "email_body", "email_subject", "in_app_body", "in_app_icon", "in_app_title", "is_active", "is_deleted", "is_sms_approved", "is_whats_app_approved", "name", "Placeholders", "push_body", "push_title", "sms_body", "sms_provider_template_id", "template_key", "updated_at", "updated_by", "whats_app_body", "whats_app_provider_template_id" },
                values: new object[] { 4, "Institution", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Invites the person who will administer an institute, with a single-use activation link.", "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <img src=\"{{ brandAssetsUrl }}/techlearns-logo.png\" alt=\"Techlearns\" width=\"168\" height=\"42\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">You're invited to run {{ UniversityName | escape }} on SkillOS</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Hello {{ AdminName | escape }},<br />\n            You have been invited to administer <strong>{{ UniversityName | escape }}</strong> as its Institute Administrator.\n          </td>\n        </tr>\n        {% if PersonalNote != blank %}\n        <tr>\n          <td style=\"padding:16px 32px 0 32px;\">\n            <div style=\"background-color:#f3f6ff;border-radius:8px;padding:12px 16px;font-size:14px;line-height:22px;color:#1f2937;white-space:pre-line;\">{{ PersonalNote | escape }}</div>\n          </td>\n        </tr>\n        {% endif %}\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <a href=\"{{ ActivationLink }}\" style=\"display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;\">{% if ExistingAccount %}Sign in to SkillOS{% else %}Accept invitation{% endif %}</a>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            {% if ExistingAccount %}It has been added to your existing SkillOS account. Sign in as you usually do:{% else %}This link expires in {{ ExpiresInDays }} days. Or copy and paste it into your browser:{% endif %}<br />\n            <span style=\"color:#0340e9;word-break:break-all;\">{{ ActivationLink }}</span>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              Techlearns — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "You're invited to run {{ UniversityName }} on SkillOS", null, null, null, true, false, false, false, "Institute admin invitation", null, null, null, null, null, "INSTITUTE_ADMIN_INVITATION", null, null, null, null });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_code",
                table: "tbl_universities",
                column: "code",
                unique: true,
                filter: "is_deleted = false AND code IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_created_by",
                table: "tbl_institute_admin_invitations",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_invitation_token_hash",
                table: "tbl_institute_admin_invitations",
                column: "invitation_token_hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_status",
                table: "tbl_institute_admin_invitations",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_university_id_email",
                table: "tbl_institute_admin_invitations",
                columns: new[] { "university_id", "email" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_updated_by",
                table: "tbl_institute_admin_invitations",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_institute_admin_invitations");

            migrationBuilder.DropIndex(
                name: "IX_tbl_universities_code",
                table: "tbl_universities");

            migrationBuilder.DeleteData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 4);

            migrationBuilder.DropColumn(
                name: "aliases",
                table: "tbl_universities");

            migrationBuilder.DropColumn(
                name: "code",
                table: "tbl_universities");

            migrationBuilder.DropColumn(
                name: "short_name",
                table: "tbl_universities");
        }
    }
}
