using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteSubmissionReviewAndVersioning : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learner_submission_attempts_tbl_learner_submissions_sub~",
                table: "tbl_learner_submission_attempts");

            migrationBuilder.AddColumn<long>(
                name: "review_version",
                table: "tbl_learner_submissions",
                type: "bigint",
                nullable: false,
                defaultValue: 1L);

            migrationBuilder.AddColumn<Guid>(
                name: "reviewed_attempt_id",
                table: "tbl_learner_submissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "tbl_learner_submission_reviews",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    submission_id = table.Column<Guid>(type: "uuid", nullable: false),
                    attempt_id = table.Column<Guid>(type: "uuid", nullable: true),
                    action = table.Column<byte>(type: "smallint", nullable: false),
                    score = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    max_points = table.Column<int>(type: "integer", nullable: false),
                    feedback_text = table.Column<string>(type: "character varying(10000)", maxLength: 10000, nullable: true),
                    actor_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    is_legacy_origin = table.Column<bool>(type: "boolean", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learner_submission_reviews", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_reviews_tbl_learner_submission_attem~",
                        column: x => x.attempt_id,
                        principalTable: "tbl_learner_submission_attempts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_reviews_tbl_learner_submissions_subm~",
                        column: x => x.submission_id,
                        principalTable: "tbl_learner_submissions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_reviews_tbl_users_actor_user_id",
                        column: x => x.actor_user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_reviews_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_submission_reviews_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_reviewed_attempt_id",
                table: "tbl_learner_submissions",
                column: "reviewed_attempt_id");

            // Ensure at most one non-deleted counted attempt exists per submission before creating the unique partial index.
            migrationBuilder.Sql("""
                WITH ranked AS (
                    SELECT id,
                           ROW_NUMBER() OVER (
                               PARTITION BY submission_id
                               ORDER BY attempt_number DESC, id DESC
                           ) AS rn
                    FROM tbl_learner_submission_attempts
                    WHERE is_counted_for_grade = true
                      AND is_deleted = false
                )
                UPDATE tbl_learner_submission_attempts a
                SET is_counted_for_grade = false
                FROM ranked r
                WHERE a.id = r.id
                  AND r.rn > 1;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_attempts_submission_id",
                table: "tbl_learner_submission_attempts",
                column: "submission_id",
                unique: true,
                filter: "is_counted_for_grade = true AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_submission_reviews_actor_user_id",
                table: "tbl_learner_submission_reviews",
                column: "actor_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_submission_reviews_attempt_id",
                table: "tbl_learner_submission_reviews",
                column: "attempt_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_reviews_created_by",
                table: "tbl_learner_submission_reviews",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_reviews_submission_id_reviewed_at",
                table: "tbl_learner_submission_reviews",
                columns: new[] { "submission_id", "reviewed_at" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submission_reviews_updated_by",
                table: "tbl_learner_submission_reviews",
                column: "updated_by");

            migrationBuilder.AddForeignKey(
                name: "FK_tbl_learner_submission_attempts_tbl_learner_submissions_sub~",
                table: "tbl_learner_submission_attempts",
                column: "submission_id",
                principalTable: "tbl_learner_submissions",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_tbl_learner_submissions_tbl_learner_submission_attempts_rev~",
                table: "tbl_learner_submissions",
                column: "reviewed_attempt_id",
                principalTable: "tbl_learner_submission_attempts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            // Migrate legacy Returned (3) submissions to Submitted (1) so they re-enter the grading queue.
            migrationBuilder.Sql("""
                UPDATE tbl_learner_submissions
                SET status = 1,
                    score = NULL,
                    feedback_text = NULL,
                    graded_by_user_id = NULL,
                    graded_at = NULL,
                    reviewed_attempt_id = NULL
                WHERE status = 3;
                """);

            // Backfill reviewed_attempt_id for already-graded submissions from their counted attempt.
            migrationBuilder.Sql("""
                UPDATE tbl_learner_submissions s
                SET reviewed_attempt_id = a.id
                FROM tbl_learner_submission_attempts a
                WHERE a.submission_id = s.id
                  AND a.is_counted_for_grade = true
                  AND a.is_deleted = false
                  AND s.status = 2
                  AND s.reviewed_attempt_id IS NULL;
                """);

            // Seed initial legacy review history entries for already-graded submissions.
            migrationBuilder.Sql("""
                INSERT INTO tbl_learner_submission_reviews (
                    id,
                    submission_id,
                    attempt_id,
                    action,
                    score,
                    max_points,
                    feedback_text,
                    actor_user_id,
                    reviewed_at,
                    is_legacy_origin,
                    created_by,
                    created_at,
                    updated_by,
                    updated_at,
                    is_deleted,
                    is_active
                )
                SELECT
                    gen_random_uuid(),
                    s.id,
                    s.reviewed_attempt_id,
                    1,
                    s.score,
                    s.max_points,
                    s.feedback_text,
                    s.graded_by_user_id,
                    COALESCE(s.graded_at, s.updated_at, s.created_at),
                    true,
                    s.graded_by_user_id,
                    COALESCE(s.graded_at, s.updated_at, s.created_at),
                    NULL,
                    NULL,
                    s.is_deleted,
                    s.is_active
                FROM tbl_learner_submissions s
                WHERE s.status = 2
                  AND NOT EXISTS (
                      SELECT 1
                      FROM tbl_learner_submission_reviews r
                      WHERE r.submission_id = s.id
                  );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_tbl_learner_submission_attempts_tbl_learner_submissions_sub~",
                table: "tbl_learner_submission_attempts");

            migrationBuilder.DropForeignKey(
                name: "FK_tbl_learner_submissions_tbl_learner_submission_attempts_rev~",
                table: "tbl_learner_submissions");

            migrationBuilder.DropTable(
                name: "tbl_learner_submission_reviews");

            migrationBuilder.DropIndex(
                name: "IX_tbl_learner_submissions_reviewed_attempt_id",
                table: "tbl_learner_submissions");

            migrationBuilder.DropIndex(
                name: "IX_tbl_learner_submission_attempts_submission_id",
                table: "tbl_learner_submission_attempts");

            migrationBuilder.DropColumn(
                name: "review_version",
                table: "tbl_learner_submissions");

            migrationBuilder.DropColumn(
                name: "reviewed_attempt_id",
                table: "tbl_learner_submissions");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learner_submission_attempts_tbl_learner_submissions_sub~",
                table: "tbl_learner_submission_attempts",
                column: "submission_id",
                principalTable: "tbl_learner_submissions",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
