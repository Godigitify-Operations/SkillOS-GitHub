using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteContests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "university_id",
                table: "tbl_users",
                type: "uuid",
                nullable: true);

            // When exactly one active university exists, backfill university_id for existing
            // institute-role users so they work immediately without falling back in handlers.
            migrationBuilder.Sql("""
                UPDATE tbl_users u
                SET university_id = (
                    SELECT id
                    FROM tbl_universities
                    WHERE is_deleted = false
                    LIMIT 1
                )
                WHERE u.university_id IS NULL
                  AND u.is_deleted = false
                  AND (SELECT COUNT(*) FROM tbl_universities WHERE is_deleted = false) = 1
                  AND EXISTS (
                      SELECT 1
                      FROM tbl_user_roles ur
                      INNER JOIN tbl_role_permissions rp ON rp.role_id = ur.role_id AND rp.is_deleted = false AND rp.is_active = true
                      WHERE ur.user_id = u.id
                        AND ur.is_deleted = false
                        AND ur.is_active = true
                        AND rp.menu_id BETWEEN 400 AND 499
                  );
                """);

            migrationBuilder.CreateTable(
                name: "tbl_institute_contests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    subtitle = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    series_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    guidelines = table.Column<string>(type: "text", nullable: true),
                    category = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    competency_tier = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    scope = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    domains = table.Column<List<string>>(type: "text[]", nullable: false),
                    environments = table.Column<List<string>>(type: "text[]", nullable: false),
                    programme_course_id = table.Column<Guid>(type: "uuid", nullable: true),
                    linked_course_label = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    start_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    end_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    flexible_start_window = table.Column<bool>(type: "boolean", nullable: false),
                    duration_minutes = table.Column<int>(type: "integer", nullable: false),
                    session_type = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    grace_period_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    languages = table.Column<List<string>>(type: "text[]", nullable: false),
                    full_screen_enforcement = table.Column<bool>(type: "boolean", nullable: false),
                    tab_switch_monitor = table.Column<bool>(type: "boolean", nullable: false),
                    tab_switch_limit = table.Column<int>(type: "integer", nullable: false),
                    ai_plagiarism_scan = table.Column<bool>(type: "boolean", nullable: false),
                    clipboard_lock = table.Column<bool>(type: "boolean", nullable: false),
                    partial_credit_evaluation = table.Column<bool>(type: "boolean", nullable: false),
                    scoring_style = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    scoring_model = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    real_time_leaderboard = table.Column<bool>(type: "boolean", nullable: false),
                    freeze_leaderboard_minutes = table.Column<int>(type: "integer", nullable: false),
                    anonymous_handles = table.Column<bool>(type: "boolean", nullable: false),
                    auto_issue_certificate = table.Column<bool>(type: "boolean", nullable: false),
                    completion_benchmark = table.Column<int>(type: "integer", nullable: false),
                    virtual_replay = table.Column<bool>(type: "boolean", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contests", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contests_tbl_programme_courses_programme_cour~",
                        column: x => x.programme_course_id,
                        principalTable: "tbl_programme_courses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contests_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contests_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contests_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_cohorts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_name_snapshot = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_cohorts", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_cohorts_tbl_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "tbl_cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_cohorts_tbl_institute_contests_contes~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_cohorts_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_cohorts_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_problems",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    difficulty = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    points = table.Column<int>(type: "integer", nullable: false),
                    test_cases_count = table.Column<int>(type: "integer", nullable: false),
                    hidden_cases_count = table.Column<int>(type: "integer", nullable: false),
                    tags = table.Column<List<string>>(type: "text[]", nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_problems", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problems_tbl_institute_contests_conte~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problems_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problems_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.UpdateData(
                table: "tbl_users",
                keyColumn: "id",
                keyValue: new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1"),
                column: "university_id",
                value: null);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_university_id",
                table: "tbl_users",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_cohorts_cohort_id",
                table: "tbl_institute_contest_cohorts",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_cohorts_contest_id_cohort_id",
                table: "tbl_institute_contest_cohorts",
                columns: new[] { "contest_id", "cohort_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_cohorts_created_by",
                table: "tbl_institute_contest_cohorts",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_cohorts_updated_by",
                table: "tbl_institute_contest_cohorts",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problems_contest_id_code",
                table: "tbl_institute_contest_problems",
                columns: new[] { "contest_id", "code" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problems_created_by",
                table: "tbl_institute_contest_problems",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problems_updated_by",
                table: "tbl_institute_contest_problems",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contests_created_by",
                table: "tbl_institute_contests",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contests_programme_course_id",
                table: "tbl_institute_contests",
                column: "programme_course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contests_university_id_code",
                table: "tbl_institute_contests",
                columns: new[] { "university_id", "code" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contests_university_id_slug",
                table: "tbl_institute_contests",
                columns: new[] { "university_id", "slug" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contests_university_id_status_start_at_utc",
                table: "tbl_institute_contests",
                columns: new[] { "university_id", "status", "start_at_utc" },
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contests_updated_by",
                table: "tbl_institute_contests",
                column: "updated_by");

            migrationBuilder.AddForeignKey(
                name: "FK_tbl_users_tbl_universities_university_id",
                table: "tbl_users",
                column: "university_id",
                principalTable: "tbl_universities",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_tbl_users_tbl_universities_university_id",
                table: "tbl_users");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_cohorts");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_problems");

            migrationBuilder.DropTable(
                name: "tbl_institute_contests");

            migrationBuilder.DropIndex(
                name: "IX_tbl_users_university_id",
                table: "tbl_users");

            migrationBuilder.DropColumn(
                name: "university_id",
                table: "tbl_users");
        }
    }
}
