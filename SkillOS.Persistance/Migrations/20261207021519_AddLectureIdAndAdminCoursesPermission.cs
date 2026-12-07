using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddLectureIdAndAdminCoursesPermission : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "lecture_id",
                table: "tbl_course_labs",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "lecture_id",
                table: "tbl_course_assignments",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_labs_lecture_id",
                table: "tbl_course_labs",
                column: "lecture_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_assignments_lecture_id",
                table: "tbl_course_assignments",
                column: "lecture_id");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_lectures_lectu~",
                table: "tbl_course_assignments",
                column: "lecture_id",
                principalTable: "tbl_course_curriculum_lectures",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_lectures_lecture_id",
                table: "tbl_course_labs",
                column: "lecture_id",
                principalTable: "tbl_course_curriculum_lectures",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[] { 32, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 402, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 32);

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_lectures_lectu~",
                table: "tbl_course_assignments");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_lectures_lecture_id",
                table: "tbl_course_labs");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_labs_lecture_id",
                table: "tbl_course_labs");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_assignments_lecture_id",
                table: "tbl_course_assignments");

            migrationBuilder.DropColumn(
                name: "lecture_id",
                table: "tbl_course_labs");

            migrationBuilder.DropColumn(
                name: "lecture_id",
                table: "tbl_course_assignments");
        }
    }
}
