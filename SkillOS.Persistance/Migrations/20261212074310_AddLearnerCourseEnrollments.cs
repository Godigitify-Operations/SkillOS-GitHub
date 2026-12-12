using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddLearnerCourseEnrollments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "programme_course_id",
                table: "tbl_learner_submissions",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AlterColumn<Guid>(
                name: "programme_course_id",
                table: "tbl_learner_lecture_progress",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.CreateTable(
                name: "tbl_learner_course_enrollments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    learner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    enrolled_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learner_course_enrollments", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_learner_course_enrollments_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_course_enrollments_tbl_learners_learner_id",
                        column: x => x.learner_id,
                        principalTable: "tbl_learners",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_course_enrollments_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_course_enrollments_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_learner_id_course_assignment_id",
                table: "tbl_learner_submissions",
                columns: new[] { "learner_id", "course_assignment_id" },
                unique: true,
                filter: "programme_course_id IS NULL AND course_assignment_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_submissions_learner_id_course_lab_id",
                table: "tbl_learner_submissions",
                columns: new[] { "learner_id", "course_lab_id" },
                unique: true,
                filter: "programme_course_id IS NULL AND course_lab_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_lecture_progress_learner_id_lecture_id",
                table: "tbl_learner_lecture_progress",
                columns: new[] { "learner_id", "lecture_id" },
                unique: true,
                filter: "programme_course_id IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_course_enrollments_course_id",
                table: "tbl_learner_course_enrollments",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_course_enrollments_created_by",
                table: "tbl_learner_course_enrollments",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_course_enrollments_learner_id_course_id",
                table: "tbl_learner_course_enrollments",
                columns: new[] { "learner_id", "course_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_course_enrollments_updated_by",
                table: "tbl_learner_course_enrollments",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_learner_course_enrollments");

            migrationBuilder.DropIndex(
                name: "IX_tbl_learner_submissions_learner_id_course_assignment_id",
                table: "tbl_learner_submissions");

            migrationBuilder.DropIndex(
                name: "IX_tbl_learner_submissions_learner_id_course_lab_id",
                table: "tbl_learner_submissions");

            migrationBuilder.DropIndex(
                name: "IX_tbl_learner_lecture_progress_learner_id_lecture_id",
                table: "tbl_learner_lecture_progress");

            migrationBuilder.AlterColumn<Guid>(
                name: "programme_course_id",
                table: "tbl_learner_submissions",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "programme_course_id",
                table: "tbl_learner_lecture_progress",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
