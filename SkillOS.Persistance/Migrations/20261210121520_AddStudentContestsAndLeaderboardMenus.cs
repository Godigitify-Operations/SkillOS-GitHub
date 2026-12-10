using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentContestsAndLeaderboardMenus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[,]
                {
                    { 204, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Browse and join coding contests and hackathons", 4, "Trophy", false, 2, "Contests", 1, null, new[] { 1 }, "/contests", null },
                    { 205, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Contest rankings and top performers", 5, "BarChart3", false, 2, "Leaderboard", 1, null, new[] { 1 }, "/leaderboard", null }
                });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 42, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 204, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 43, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 205, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 42);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 43);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 204);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 205);
        }
    }
}
