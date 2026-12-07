using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteContestMonitorTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_announcements",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    message = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    sent_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sent_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_announcements", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_institute_contests_~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_users_created_by_us~",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_users_updated_by_us~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_participants",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_name_snapshot = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    initials_snapshot = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    roll_number_snapshot = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    section_snapshot = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    joined_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    last_active_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    total_score = table.Column<int>(type: "integer", nullable: false),
                    penalty_seconds = table.Column<int>(type: "integer", nullable: false),
                    tab_switches = table.Column<int>(type: "integer", nullable: false),
                    integrity_note = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_participants", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_institute_contests_c~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_users_updated_by_use~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_integrity_alerts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    participant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_name_snapshot = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    roll_number_snapshot = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    severity = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    signal = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    detail = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    detected_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    is_resolved = table.Column<bool>(type: "boolean", nullable: false),
                    resolved_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    resolved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_integrity_alerts", x => x.id);
                    table.ForeignKey(
                        name: "fk_contest_integrity_alerts_contest",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_integrity_alerts_participant",
                        column: x => x.participant_id,
                        principalTable: "tbl_institute_contest_participants",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_integrity_alerts_tbl_users_updated_by~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_integrity_alerts_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_submissions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    problem_id = table.Column<Guid>(type: "uuid", nullable: false),
                    participant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    problem_code_snapshot = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    problem_title_snapshot = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    language = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    source_code = table.Column<string>(type: "text", nullable: false),
                    verdict = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    runtime_ms = table.Column<int>(type: "integer", nullable: false),
                    minutes_elapsed = table.Column<int>(type: "integer", nullable: false),
                    submitted_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_submissions", x => x.id);
                    table.ForeignKey(
                        name: "fk_contest_submissions_contest",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_submissions_participant",
                        column: x => x.participant_id,
                        principalTable: "tbl_institute_contest_participants",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_submissions_problem",
                        column: x => x.problem_id,
                        principalTable: "tbl_institute_contest_problems",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_submissions_tbl_users_updated_by_user~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_submissions_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.UpdateData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 1,
                columns: new[] { "email_body", "email_subject", "sms_body" },
                values: new object[] { "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <!-- The brand bar. A 4px block of colour is the one flourish that survives every\n             client, needs no image, and is still there when images are blocked. -->\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <!-- Sized in the tag as well as the style: Outlook ignores CSS width on an image,\n                 and an unsized 598px logo would blow the 480px card apart. -->\n            <img src=\"{{ brandAssetsUrl }}/techlearns-logo.png\" alt=\"Techlearns\" width=\"168\" height=\"42\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">Confirm your email address</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Enter this code to finish creating your Techlearns account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <div style=\"display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#0340e9;background-color:#eef2ff;border-radius:12px;padding:16px 12px 16px 24px;\">{{ code }}</div>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            The code expires in {{ expiryMinutes }} minutes. If you did not ask to create an account, you can ignore this email — nothing has been created.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              Techlearns — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "{{ code }} is your Techlearns verification code", "{{ code }} is your Techlearns verification code. It expires in {{ expiryMinutes }} minutes. Do not share it with anyone." });

            migrationBuilder.UpdateData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 2,
                columns: new[] { "email_body", "email_subject" },
                values: new object[] { "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <img src=\"{{ brandAssetsUrl }}/techlearns-logo.png\" alt=\"Techlearns\" width=\"168\" height=\"42\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">You are invited to Techlearns!</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Hello {{ StudentName }},<br />\n            You have been invited by <strong>{{ UniversityName }}</strong> to activate your student account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <a href=\"{{ ActivationLink }}\" style=\"display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;\">Activate Your Account</a>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            Or copy and paste this link into your browser:<br />\n            <span style=\"color:#0340e9;word-break:break-all;\">{{ ActivationLink }}</span>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              Techlearns — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "You have been invited to join {{ UniversityName }} on Techlearns" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_contest_id_sent_at_utc",
                table: "tbl_institute_contest_announcements",
                columns: new[] { "contest_id", "sent_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_created_by",
                table: "tbl_institute_contest_announcements",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_updated_by",
                table: "tbl_institute_contest_announcements",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_contest_id_is_resolv~",
                table: "tbl_institute_contest_integrity_alerts",
                columns: new[] { "contest_id", "is_resolved", "detected_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_created_by",
                table: "tbl_institute_contest_integrity_alerts",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_integrity_alerts_participant_id",
                table: "tbl_institute_contest_integrity_alerts",
                column: "participant_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_updated_by",
                table: "tbl_institute_contest_integrity_alerts",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_contest_id_user_id",
                table: "tbl_institute_contest_participants",
                columns: new[] { "contest_id", "user_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_created_by",
                table: "tbl_institute_contest_participants",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_updated_by",
                table: "tbl_institute_contest_participants",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_contest_id_submitted_at_u~",
                table: "tbl_institute_contest_submissions",
                columns: new[] { "contest_id", "submitted_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_created_by",
                table: "tbl_institute_contest_submissions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_submissions_participant_id",
                table: "tbl_institute_contest_submissions",
                column: "participant_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_submissions_problem_id",
                table: "tbl_institute_contest_submissions",
                column: "problem_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_updated_by",
                table: "tbl_institute_contest_submissions",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_institute_contest_announcements");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_integrity_alerts");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_submissions");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_participants");

            migrationBuilder.UpdateData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 1,
                columns: new[] { "email_body", "email_subject", "sms_body" },
                values: new object[] { "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <!-- The brand bar. A 4px block of colour is the one flourish that survives every\n             client, needs no image, and is still there when images are blocked. -->\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <!-- Sized in the tag as well as the style: Outlook ignores CSS width on an image,\n                 and an unsized 598px logo would blow the 480px card apart. -->\n            <img src=\"https://stskillosprodcin.blob.core.windows.net/brand/logo.png\" alt=\"SkillOS\" width=\"168\" height=\"71\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">Confirm your email address</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Enter this code to finish creating your SkillOS account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <div style=\"display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#0340e9;background-color:#eef2ff;border-radius:12px;padding:16px 12px 16px 24px;\">{{ code }}</div>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            The code expires in {{ expiryMinutes }} minutes. If you did not ask to create an account, you can ignore this email — nothing has been created.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              SkillOS — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "{{ code }} is your SkillOS verification code", "{{ code }} is your SkillOS verification code. It expires in {{ expiryMinutes }} minutes. Do not share it with anyone." });

            migrationBuilder.UpdateData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 2,
                columns: new[] { "email_body", "email_subject" },
                values: new object[] { "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <img src=\"https://stskillosprodcin.blob.core.windows.net/brand/logo.png\" alt=\"SkillOS\" width=\"168\" height=\"71\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">You are invited to SkillOS!</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Hello {{ StudentName }},<br />\n            You have been invited by <strong>{{ UniversityName }}</strong> to activate your student account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <a href=\"{{ ActivationLink }}\" style=\"display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;\">Activate Your Account</a>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            Or copy and paste this link into your browser:<br />\n            <span style=\"color:#0340e9;word-break:break-all;\">{{ ActivationLink }}</span>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              SkillOS — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "You have been invited to join {{ UniversityName }} on SkillOS" });
        }
    }
}
