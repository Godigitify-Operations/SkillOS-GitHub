using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class ConsolidateCohortsAndManageStudentsUpdates : Migration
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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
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
