using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddCohortMentorsAndInvitations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "enrollment_source",
                table: "tbl_cohort_members");

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                columns: new[] { "description", "name", "route" },
                values: new object[] { "Browse student records", "Manage Students", "/admin/students" });

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_instructors_tbl_users_created_by_user_id",
                table: "tbl_instructors");

            migrationBuilder.AddColumn<Guid>(
                name: "user_id",
                table: "tbl_instructors",
                type: "uuid",
                nullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_institute_contests",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.CreateTable(
                name: "tbl_cohort_mentors",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    instructor_id = table.Column<Guid>(type: "uuid", nullable: false),
                    is_lead = table.Column<bool>(type: "boolean", nullable: false),
                    assigned_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_cohort_mentors", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_mentors_tbl_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_mentors_tbl_instructors_instructor_id",
                        column: x => x.instructor_id,
                        principalTable: "tbl_instructors",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_mentors_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_mentors_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_mentor_invitations",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    university_id = table.Column<Guid>(type: "uuid", nullable: true),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    full_name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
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
                    table.PrimaryKey("PK_tbl_mentor_invitations", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_mentor_invitations_tbl_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_mentor_invitations_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_mentor_invitations_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_mentor_invitations_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_notification_templates",
                columns: new[] { "id", "category", "created_at", "created_by", "description", "email_body", "email_subject", "in_app_body", "in_app_icon", "in_app_title", "is_active", "is_deleted", "is_sms_approved", "is_whats_app_approved", "name", "Placeholders", "push_body", "push_title", "sms_body", "sms_provider_template_id", "template_key", "updated_at", "updated_by", "whats_app_body", "whats_app_provider_template_id" },
                values: new object[] { 3, "Institution", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "The invitation email sent to mentors by institute admins with personalized activation link.", "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <img src=\"{{ brandAssetsUrl }}/techlearns-logo.png\" alt=\"Techlearns\" width=\"168\" height=\"42\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">You are invited as a Mentor!</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Hello {{ MentorName }},<br />\n            You have been invited by <strong>{{ UniversityName }}</strong> to mentor batch <strong>{{ BatchName }}</strong> on Techlearns.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <a href=\"{{ ActivationLink }}\" style=\"display:inline-block;font-size:15px;font-weight:600;color:#ffffff;background-color:#0340e9;border-radius:8px;padding:12px 24px;text-decoration:none;\">Accept Invitation &amp; Activate</a>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:16px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            Or copy and paste this link into your browser:<br />\n            <span style=\"color:#0340e9;word-break:break-all;\">{{ ActivationLink }}</span>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              Techlearns — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "You have been invited as a Mentor to {{ UniversityName }} on Techlearns", null, null, null, true, false, false, false, "Mentor institution invitation", null, null, null, null, null, "MENTOR_INSTITUTION_INVITATION", null, null, null, null });

            migrationBuilder.Sql("""
                INSERT INTO tbl_roles (id, created_at, created_by, description, is_active, is_deleted, name, updated_at, updated_by)
                VALUES ('5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, 'Faculty instructor/mentor assigned to batches for courses, submissions, and grading', TRUE, FALSE, 'Instructor', NULL, NULL)
                ON CONFLICT DO NOTHING;

                SELECT setval(pg_get_serial_sequence('tbl_role_permissions', 'id'), COALESCE((SELECT MAX(id) FROM tbl_role_permissions), 1));

                INSERT INTO tbl_role_permissions (created_at, created_by, is_active, is_deleted, menu_id, permissions, role_id, updated_at, updated_by)
                VALUES
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 401, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 402, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 403, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 404, ARRAY[1,2,3,4]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 405, ARRAY[1,2,3,4]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 301, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 302, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 303, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL),
                    (TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, 304, ARRAY[1]::integer[], '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618', NULL, NULL)
                ON CONFLICT DO NOTHING;
                """);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_instructors_user_id",
                table: "tbl_instructors",
                column: "user_id");

            migrationBuilder.Sql("""
                CREATE UNIQUE INDEX IF NOT EXISTS ix_tbl_institute_contests_global_code ON tbl_institute_contests (code) WHERE is_deleted = false AND university_id IS NULL;
                CREATE UNIQUE INDEX IF NOT EXISTS ix_tbl_institute_contests_global_slug ON tbl_institute_contests (slug) WHERE is_deleted = false AND university_id IS NULL;
                """);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohort_mentors_cohort_id",
                table: "tbl_cohort_mentors",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_mentors_cohort_id_instructor_id",
                table: "tbl_cohort_mentors",
                columns: new[] { "cohort_id", "instructor_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_mentors_created_by",
                table: "tbl_cohort_mentors",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohort_mentors_instructor_id",
                table: "tbl_cohort_mentors",
                column: "instructor_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_mentors_updated_by",
                table: "tbl_cohort_mentors",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_mentor_invitations_cohort_id",
                table: "tbl_mentor_invitations",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_cohort_id_email",
                table: "tbl_mentor_invitations",
                columns: new[] { "cohort_id", "email" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_created_by",
                table: "tbl_mentor_invitations",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_email",
                table: "tbl_mentor_invitations",
                column: "email");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_invitation_token_hash",
                table: "tbl_mentor_invitations",
                column: "invitation_token_hash");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_status",
                table: "tbl_mentor_invitations",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_mentor_invitations_university_id",
                table: "tbl_mentor_invitations",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_mentor_invitations_updated_by",
                table: "tbl_mentor_invitations",
                column: "updated_by");

            migrationBuilder.AddForeignKey(
                name: "FK_tbl_instructors_tbl_users_created_by",
                table: "tbl_instructors",
                column: "created_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_instructors_tbl_users_user_id1",
                table: "tbl_instructors",
                column: "user_id",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_tbl_instructors_tbl_users_created_by",
                table: "tbl_instructors");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_instructors_tbl_users_user_id1",
                table: "tbl_instructors");

            migrationBuilder.DropTable(
                name: "tbl_cohort_mentors");

            migrationBuilder.DropTable(
                name: "tbl_mentor_invitations");

            migrationBuilder.DropIndex(
                name: "ix_tbl_instructors_user_id",
                table: "tbl_instructors");

            migrationBuilder.DropIndex(
                name: "ix_tbl_institute_contests_global_code",
                table: "tbl_institute_contests");

            migrationBuilder.DropIndex(
                name: "ix_tbl_institute_contests_global_slug",
                table: "tbl_institute_contests");

            migrationBuilder.DeleteData(
                table: "tbl_notification_templates",
                keyColumn: "id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 33);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 34);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 35);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 36);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 37);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 38);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 39);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 40);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 41);

            migrationBuilder.DeleteData(
                table: "tbl_roles",
                keyColumn: "id",
                keyValue: new Guid("5a8d1c73-9e42-4b6f-a315-7c2e9f04b618"));

            migrationBuilder.DropColumn(
                name: "user_id",
                table: "tbl_instructors");

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_institute_contests",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_instructors_tbl_users_created_by_user_id",
                table: "tbl_instructors",
                column: "created_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddColumn<int>(
                name: "enrollment_source",
                table: "tbl_cohort_members",
                type: "integer",
                nullable: false,
                defaultValue: 2);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                columns: new[] { "description", "name", "route" },
                values: new object[] { "Browse learner records", "Manage Learners", "/admin/learners" });
        }
    }
}
