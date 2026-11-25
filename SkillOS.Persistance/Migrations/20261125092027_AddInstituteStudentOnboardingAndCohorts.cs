using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteStudentOnboardingAndCohorts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create tbl_cohorts
            migrationBuilder.CreateTable(
                name: "tbl_cohorts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    programme_id = table.Column<int>(type: "integer", nullable: true),
                    start_year = table.Column<int>(type: "integer", nullable: true),
                    end_year = table.Column<int>(type: "integer", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_cohorts", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_cohorts_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_cohorts_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_cohorts_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_cohorts_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_created_by",
                table: "tbl_cohorts",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohorts_programme_id",
                table: "tbl_cohorts",
                column: "programme_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohorts_university_id",
                table: "tbl_cohorts",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_university_id_code",
                table: "tbl_cohorts",
                columns: new[] { "university_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_updated_by",
                table: "tbl_cohorts",
                column: "updated_by");

            // 2. Create tbl_student_invitations
            migrationBuilder.CreateTable(
                name: "tbl_student_invitations",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: true),
                    batch_name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    programme_id = table.Column<int>(type: "integer", nullable: true),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    full_name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    roll_number = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    invitation_token_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    invitation_token_salt = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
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
                    table.PrimaryKey("PK_tbl_student_invitations", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_student_invitations_tbl_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_student_invitations_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_student_invitations_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_student_invitations_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_student_invitations_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "ix_tbl_student_invitations_cohort_id",
                table: "tbl_student_invitations",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_created_by",
                table: "tbl_student_invitations",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_email",
                table: "tbl_student_invitations",
                column: "email");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_invitation_token_hash",
                table: "tbl_student_invitations",
                column: "invitation_token_hash");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_student_invitations_programme_id",
                table: "tbl_student_invitations",
                column: "programme_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_status",
                table: "tbl_student_invitations",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_student_invitations_university_id",
                table: "tbl_student_invitations",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_university_id_email",
                table: "tbl_student_invitations",
                columns: new[] { "university_id", "email" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_student_invitations_updated_by",
                table: "tbl_student_invitations",
                column: "updated_by");

            // 3. Add university_id and cohort_id to tbl_learners
            migrationBuilder.AddColumn<Guid>(
                name: "cohort_id",
                table: "tbl_learners",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "university_id",
                table: "tbl_learners",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_cohort_id",
                table: "tbl_learners",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_university_id",
                table: "tbl_learners",
                column: "university_id");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learners_tbl_cohorts_cohort_id",
                table: "tbl_learners",
                column: "cohort_id",
                principalTable: "tbl_cohorts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learners_tbl_universities_university_id",
                table: "tbl_learners",
                column: "university_id",
                principalTable: "tbl_universities",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            // 4. Seed student invitation email template
            migrationBuilder.InsertData(
                table: "tbl_notification_templates",
                columns: new[] { "id", "category", "created_at", "created_by", "description", "email_body", "email_subject", "in_app_body", "in_app_icon", "in_app_title", "is_active", "is_deleted", "is_sms_approved", "is_whats_app_approved", "name", "Placeholders", "push_body", "push_title", "sms_body", "sms_provider_template_id", "template_key", "updated_at", "updated_by", "whats_app_body", "whats_app_provider_template_id" },
                values: new object[] { 2, "Institution", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "The invitation email sent to students by institute admins with personalized activation link.", "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <img src=\"https://stskillosprodcin.blob.core.windows.net/brand/logo.png\" alt=\"SkillOS\" width=\"168\" height=\"71\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">You are invited to SkillOS!</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Hello {{ StudentName }},<br />\n            You have been invited by <strong>{{ UniversityName }}</strong> to activate your student account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <a href=\"{{ ActivationLink }}\" style=\"display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;\">Activate Your Account</a>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            Or copy and paste this link into your browser:<br />\n            <span style=\"color:#0340e9;word-break:break-all;\">{{ ActivationLink }}</span>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              SkillOS — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "You have been invited to join {{ UniversityName }} on SkillOS", null, null, null, true, false, false, false, "Student institution invitation", null, null, null, null, null, "STUDENT_INSTITUTION_INVITATION", null, null, null, null });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learners_tbl_cohorts_cohort_id",
                table: "tbl_learners");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learners_tbl_universities_university_id",
                table: "tbl_learners");

            migrationBuilder.DropIndex(
                name: "ix_tbl_learners_cohort_id",
                table: "tbl_learners");

            migrationBuilder.DropIndex(
                name: "ix_tbl_learners_university_id",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "cohort_id",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "university_id",
                table: "tbl_learners");

            migrationBuilder.DropTable(
                name: "tbl_student_invitations");

            migrationBuilder.DropTable(
                name: "tbl_cohorts");

            migrationBuilder.DeleteData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 2);
        }
    }
}
