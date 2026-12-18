using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddCourseCodeToCourseDetail : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "course_code",
                table: "tbl_courses_detail",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_course_code",
                table: "tbl_courses_detail",
                column: "course_code",
                unique: true,
                filter: "course_code IS NOT NULL AND is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_courses_detail_course_code",
                table: "tbl_courses_detail");

            migrationBuilder.DropColumn(
                name: "course_code",
                table: "tbl_courses_detail");
        }
    }
}
