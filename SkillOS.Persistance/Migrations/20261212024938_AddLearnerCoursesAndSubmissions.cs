using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddLearnerCoursesAndSubmissions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses");

            migrationBuilder.RenameIndex(
                name: "ix_tbl_programme_courses_cohort_id",
                table: "tbl_programme_courses",
                newName: "IX_tbl_programme_courses_cohort_id");

            migrationBuilder.AddColumn<Guid>(
                name: "course_id",
                table: "tbl_course_resources",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "module_id",
                table: "tbl_course_resources",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "duration_seconds",
                table: "tbl_course_curriculum_lectures",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "tbl_course_announcements",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    programme_course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    author_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    body = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: false),
                    is_pinned = table.Column<bool>(type: "boolean", nullable: false),
                    is_published = table.Column<bool>(type: "boolean", nullable: false),
                    published_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_announcements", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_announcements_tbl_programme_courses_programme_co~",
                        column: x => x.programme_course_id,
                        principalTable: "tbl_programme_courses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_course_announcements_tbl_users_author_user_id",
                        column: x => x.author_user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_course_announcements_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_announcements_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_learner_lecture_progress",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    learner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    programme_course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lecture_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<byte>(type: "smallint", nullable: false),
                    last_position_seconds = table.Column<int>(type: "integer", nullable: false),
                    furthest_position_seconds = table.Column<int>(type: "integer", nullable: false),
                    started_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    last_accessed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learner_lecture_progress", x => x.id);
                    table.CheckConstraint("ck_lecture_progress_positions", "last_position_seconds >= 0 AND furthest_position_seconds >= last_position_seconds");
                    table.ForeignKey(
                        name: "fk_tbl_learner_lecture_progress_tbl_course_curriculum_lectures~",
                        column: x => x.lecture_id,
                        principalTable: "tbl_course_curriculum_lectures",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_lecture_progress_tbl_learners_learner_id",
                        column: x => x.learner_id,
                        principalTable: "tbl_learners",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_lecture_progress_tbl_programme_courses_programm~",
                        column: x => x.programme_course_id,
                        principalTable: "tbl_programme_courses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_lecture_progress_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_lecture_progress_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_learner_submissions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    learner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    programme_course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    work_item_type = table.Column<byte>(type: "smallint", nullable: false),
                    course_lab_id = table.Column<Guid>(type: "uuid", nullable: true),
                    course_assignment_id = table.Column<Guid>(type: "uuid", nullable: true),
                    status = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    latest_attempt_number = table.Column<int>(type: "integer", nullable: false),
                    first_submitted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    last_submitted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    score = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    max_points = table.Column<int>(type: "integer", nullable: false),
                    graded_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    graded_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    feedback_text = table.Column<string>(type: "character varying(10000)", maxLength: 10000, nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learner_submissions", x => x.id);
                    table.CheckConstraint("ck_learner_submissions_work_item", "(course_lab_id IS NOT NULL AND course_assignment_id IS NULL AND work_item_type = 1) OR (course_lab_id IS NULL AND course_assignment_id IS NOT NULL AND work_item_type = 2)");
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_course_assignments_course_assig~",
                        column: x => x.course_assignment_id,
                        principalTable: "tbl_course_assignments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_course_labs_course_lab_id",
                        column: x => x.course_lab_id,
                        principalTable: "tbl_course_labs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_learners_learner_id",
                        column: x => x.learner_id,
                        principalTable: "tbl_learners",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_programme_courses_programme_cou~",
                        column: x => x.programme_course_id,
                        principalTable: "tbl_programme_courses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_users_graded_by_user_id",
                        column: x => x.graded_by_user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submissions_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_learner_submission_attempts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    submission_id = table.Column<Guid>(type: "uuid", nullable: false),
                    attempt_number = table.Column<int>(type: "integer", nullable: false),
                    kind = table.Column<byte>(type: "smallint", nullable: false),
                    submitted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    is_late = table.Column<bool>(type: "boolean", nullable: false),
                    academic_integrity_declared = table.Column<bool>(type: "boolean", nullable: false),
                    file_blob_key = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    file_name = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: true),
                    file_size_bytes = table.Column<long>(type: "bigint", nullable: true),
                    content_type = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    external_url = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    language = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    source_code = table.Column<string>(type: "text", nullable: true),
                    tests_passed = table.Column<int>(type: "integer", nullable: true),
                    tests_total = table.Column<int>(type: "integer", nullable: true),
                    auto_score = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    execution_time_ms = table.Column<int>(type: "integer", nullable: true),
                    test_results_json = table.Column<string>(type: "text", nullable: true),
                    is_counted_for_grade = table.Column<bool>(type: "boolean", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learner_submission_attempts", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_attempts_tbl_learner_submissions_sub~",
                        column: x => x.submission_id,
                        principalTable: "tbl_learner_submissions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_attempts_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_attempts_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_cohort_id_semester_course_code",
                table: "tbl_programme_courses",
                columns: new[] { "cohort_id", "semester", "course_code" },
                unique: true,
                filter: "cohort_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_cohort_id_semester_course_id",
                table: "tbl_programme_courses",
                columns: new[] { "cohort_id", "semester", "course_id" },
                unique: true,
                filter: "cohort_id IS NOT NULL AND course_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses",
                columns: new[] { "programme_id", "semester", "course_code" },
                unique: true,
                filter: "cohort_id IS NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_resources_course_id",
                table: "tbl_course_resources",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_resources_module_id",
                table: "tbl_course_resources",
                column: "module_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_lecture_duration",
                table: "tbl_course_curriculum_lectures",
                sql: "duration_seconds IS NULL OR duration_seconds > 0");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_announcements_author_user_id",
                table: "tbl_course_announcements",
                column: "author_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_announcements_created_by",
                table: "tbl_course_announcements",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_announcements_programme_course_id_is_published_p~",
                table: "tbl_course_announcements",
                columns: new[] { "programme_course_id", "is_published", "published_at" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_announcements_updated_by",
                table: "tbl_course_announcements",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_lecture_progress_created_by",
                table: "tbl_learner_lecture_progress",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_lecture_progress_learner_id_programme_course_id~",
                table: "tbl_learner_lecture_progress",
                columns: new[] { "learner_id", "programme_course_id", "lecture_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_lecture_progress_lecture_id",
                table: "tbl_learner_lecture_progress",
                column: "lecture_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_lecture_progress_programme_course_id",
                table: "tbl_learner_lecture_progress",
                column: "programme_course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_lecture_progress_updated_by",
                table: "tbl_learner_lecture_progress",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_attempts_created_by",
                table: "tbl_learner_submission_attempts",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_attempts_submission_id_attempt_number",
                table: "tbl_learner_submission_attempts",
                columns: new[] { "submission_id", "attempt_number" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_attempts_updated_by",
                table: "tbl_learner_submission_attempts",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_submissions_course_assignment_id",
                table: "tbl_learner_submissions",
                column: "course_assignment_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_submissions_course_lab_id",
                table: "tbl_learner_submissions",
                column: "course_lab_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_created_by",
                table: "tbl_learner_submissions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_submissions_graded_by_user_id",
                table: "tbl_learner_submissions",
                column: "graded_by_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_learner_id_programme_course_id_cou~1",
                table: "tbl_learner_submissions",
                columns: new[] { "learner_id", "programme_course_id", "course_lab_id" },
                unique: true,
                filter: "course_lab_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_learner_id_programme_course_id_cour~",
                table: "tbl_learner_submissions",
                columns: new[] { "learner_id", "programme_course_id", "course_assignment_id" },
                unique: true,
                filter: "course_assignment_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_programme_course_id_status",
                table: "tbl_learner_submissions",
                columns: new[] { "programme_course_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_updated_by",
                table: "tbl_learner_submissions",
                column: "updated_by");

            // Backfill module_id and course_id for existing lecture-scoped resources before
            // adding the non-nullable course_id foreign key; otherwise existing rows keep
            // Guid.Empty and fail fk_tbl_course_resources_tbl_courses_detail_course_id.
            migrationBuilder.Sql("""
                UPDATE tbl_course_resources r
                SET module_id = l.module_id,
                    course_id = m.course_id
                FROM tbl_course_curriculum_lectures l
                JOIN tbl_course_curriculum_modules m ON m.id = l.module_id
                WHERE r.lecture_id = l.id;
                """);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_modules_module_id",
                table: "tbl_course_resources",
                column: "module_id",
                principalTable: "tbl_course_curriculum_modules",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_resources_tbl_courses_detail_course_id",
                table: "tbl_course_resources",
                column: "course_id",
                principalTable: "tbl_courses_detail",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_modules_module_id",
                table: "tbl_course_resources");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_resources_tbl_courses_detail_course_id",
                table: "tbl_course_resources");

            migrationBuilder.DropTable(
                name: "tbl_course_announcements");

            migrationBuilder.DropTable(
                name: "tbl_learner_lecture_progress");

            migrationBuilder.DropTable(
                name: "tbl_learner_submission_attempts");

            migrationBuilder.DropTable(
                name: "tbl_learner_submissions");

            migrationBuilder.DropIndex(
                name: "IX_tbl_programme_courses_cohort_id_semester_course_code",
                table: "tbl_programme_courses");

            migrationBuilder.DropIndex(
                name: "IX_tbl_programme_courses_cohort_id_semester_course_id",
                table: "tbl_programme_courses");

            migrationBuilder.DropIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_resources_course_id",
                table: "tbl_course_resources");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_resources_module_id",
                table: "tbl_course_resources");

            migrationBuilder.DropCheckConstraint(
                name: "ck_lecture_duration",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropColumn(
                name: "course_id",
                table: "tbl_course_resources");

            migrationBuilder.DropColumn(
                name: "module_id",
                table: "tbl_course_resources");

            migrationBuilder.DropColumn(
                name: "duration_seconds",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_programme_courses_cohort_id",
                table: "tbl_programme_courses",
                newName: "ix_tbl_programme_courses_cohort_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses",
                columns: new[] { "programme_id", "semester", "course_code" },
                unique: true);
        }
    }
}
