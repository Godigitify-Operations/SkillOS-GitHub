using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddCohortsAndAdminLearners : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_university_id_code",
                table: "tbl_cohorts");

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_student_invitations",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_cohorts",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AlterColumn<string>(
                name: "name",
                table: "tbl_cohorts",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(150)",
                oldMaxLength: 150);

            migrationBuilder.AlterColumn<string>(
                name: "description",
                table: "tbl_cohorts",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AddColumn<int>(
                name: "cohort_type",
                table: "tbl_cohorts",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "community_link",
                table: "tbl_cohorts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "course_id",
                table: "tbl_cohorts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "currency",
                table: "tbl_cohorts",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true,
                defaultValue: "INR");

            migrationBuilder.AddColumn<int>(
                name: "current_semester",
                table: "tbl_cohorts",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "delivery_mode",
                table: "tbl_cohorts",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "department",
                table: "tbl_cohorts",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "end_date",
                table: "tbl_cohorts",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<DateTime>(
                name: "enrollment_closes_at",
                table: "tbl_cohorts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "enrollment_opens_at",
                table: "tbl_cohorts",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "issue_certificate",
                table: "tbl_cohorts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "lead_instructor_id",
                table: "tbl_cohorts",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "live_session_link",
                table: "tbl_cohorts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "max_seats",
                table: "tbl_cohorts",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "min_seats",
                table: "tbl_cohorts",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "price",
                table: "tbl_cohorts",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "refund_policy",
                table: "tbl_cohorts",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "section",
                table: "tbl_cohorts",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "slug",
                table: "tbl_cohorts",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "start_date",
                table: "tbl_cohorts",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<int>(
                name: "status",
                table: "tbl_cohorts",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "timezone",
                table: "tbl_cohorts",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "Asia/Kolkata");

            migrationBuilder.AddColumn<int>(
                name: "visibility",
                table: "tbl_cohorts",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.Sql(
                "UPDATE tbl_cohorts SET start_date = created_at, end_date = created_at + interval '6 months' WHERE start_date = '0001-01-01'");

            migrationBuilder.CreateTable(
                name: "tbl_cohort_members",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    learner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    joined_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    left_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    left_reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    transferred_to_cohort_id = table.Column<Guid>(type: "uuid", nullable: true),
                    enrollment_source = table.Column<int>(type: "integer", nullable: false, defaultValue: 2),
                    payment_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_cohort_members", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_cohort_members_tbl_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_tbl_cohort_members_tbl_cohorts_transferred_to_cohort_id",
                        column: x => x.transferred_to_cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_members_tbl_learners_learner_id",
                        column: x => x.learner_id,
                        principalTable: "tbl_learners",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_members_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_cohort_members_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                column: "permissions_supported",
                value: new[] { 1, 2, 3, 4 });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 7,
                column: "permissions",
                value: new[] { 1, 2, 3, 4 });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_university_id_code",
                table: "tbl_cohorts",
                columns: new[] { "university_id", "code" },
                unique: true,
                filter: "university_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_public_code",
                table: "tbl_cohorts",
                column: "code",
                unique: true,
                filter: "university_id IS NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_cohort_type",
                table: "tbl_cohorts",
                column: "cohort_type");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohorts_course_id",
                table: "tbl_cohorts",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohorts_lead_instructor_id",
                table: "tbl_cohorts",
                column: "lead_instructor_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_slug",
                table: "tbl_cohorts",
                column: "slug",
                unique: true,
                filter: "slug IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_status",
                table: "tbl_cohorts",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_cohort_id",
                table: "tbl_cohort_members",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_cohort_id_learner_id",
                table: "tbl_cohort_members",
                columns: new[] { "cohort_id", "learner_id" },
                unique: true,
                filter: "status = 1 AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_created_by",
                table: "tbl_cohort_members",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_cohort_members_learner_id",
                table: "tbl_cohort_members",
                column: "learner_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_status",
                table: "tbl_cohort_members",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_transferred_to_cohort_id",
                table: "tbl_cohort_members",
                column: "transferred_to_cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohort_members_updated_by",
                table: "tbl_cohort_members",
                column: "updated_by");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_cohorts_tbl_courses_course_id",
                table: "tbl_cohorts",
                column: "course_id",
                principalTable: "tbl_courses",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_cohorts_tbl_instructors_lead_instructor_id",
                table: "tbl_cohorts",
                column: "lead_instructor_id",
                principalTable: "tbl_instructors",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_cohorts_tbl_courses_course_id",
                table: "tbl_cohorts");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_cohorts_tbl_instructors_lead_instructor_id",
                table: "tbl_cohorts");

            migrationBuilder.DropTable(
                name: "tbl_cohort_members");

            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_university_id_code",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_public_code",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_cohort_type",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "ix_tbl_cohorts_course_id",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "ix_tbl_cohorts_lead_instructor_id",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_slug",
                table: "tbl_cohorts");

            migrationBuilder.DropIndex(
                name: "IX_tbl_cohorts_status",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "cohort_type",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "community_link",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "course_id",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "currency",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "current_semester",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "delivery_mode",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "department",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "end_date",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "enrollment_closes_at",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "enrollment_opens_at",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "issue_certificate",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "lead_instructor_id",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "live_session_link",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "max_seats",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "min_seats",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "price",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "refund_policy",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "section",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "slug",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "start_date",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "status",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "timezone",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "visibility",
                table: "tbl_cohorts");

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_student_invitations",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_cohorts",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "name",
                table: "tbl_cohorts",
                type: "character varying(150)",
                maxLength: 150,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200);

            migrationBuilder.AlterColumn<string>(
                name: "description",
                table: "tbl_cohorts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(2000)",
                oldMaxLength: 2000,
                oldNullable: true);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                column: "permissions_supported",
                value: new[] { 1 });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 7,
                column: "permissions",
                value: new[] { 1 });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_cohorts_university_id_code",
                table: "tbl_cohorts",
                columns: new[] { "university_id", "code" },
                unique: true);
        }
    }
}
