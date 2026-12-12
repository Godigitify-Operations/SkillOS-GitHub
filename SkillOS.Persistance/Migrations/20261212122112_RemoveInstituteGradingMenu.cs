using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class RemoveInstituteGradingMenu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 405,
                column: "is_deleted",
                value: true);

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 22,
                columns: new[] { "is_active", "is_deleted" },
                values: new object[] { false, true });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 37,
                columns: new[] { "is_active", "is_deleted" },
                values: new object[] { false, true });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 405,
                column: "is_deleted",
                value: false);

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 22,
                columns: new[] { "is_active", "is_deleted" },
                values: new object[] { true, false });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 37,
                columns: new[] { "is_active", "is_deleted" },
                values: new object[] { true, false });
        }
    }
}
