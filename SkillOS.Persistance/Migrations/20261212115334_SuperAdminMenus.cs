using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class SuperAdminMenus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 8);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 9);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 10);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 11);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 48);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 102,
                columns: new[] { "description", "name" },
                values: new object[] { "Create roles and grant them menu permissions", "Roles & Permissions" });

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 105,
                column: "name",
                value: "Activity Log");

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                column: "name",
                value: "Students");

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 108, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Onboard and manage partner institutes", 8, "Building2", false, 1, "Institutes", 2, null, new[] { 1, 2, 3, 4 }, "/admin/institutes", null });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[] { 49, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 108, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 49);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 108);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 102,
                columns: new[] { "description", "name" },
                values: new object[] { "Create and edit roles", "Manage Roles" });

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 105,
                column: "name",
                value: "Activity Logs");

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 107,
                column: "name",
                value: "Manage Students");

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 101, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 103, new[] { 1, 2, 3 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 104, new[] { 1, 2, 3 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 301, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 9, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 302, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 10, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 303, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 11, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 304, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 48, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 206, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null }
                });
        }
    }
}
