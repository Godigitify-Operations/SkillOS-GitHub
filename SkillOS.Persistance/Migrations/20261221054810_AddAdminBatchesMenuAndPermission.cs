using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddAdminBatchesMenuAndPermission : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 109, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage student batches and cohorts across institutes", 9, "Layers", false, 1, "Batches", 2, null, new[] { 1, 2, 3, 4 }, "/admin/batches", null });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[] { 51, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 109, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 51);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 109);
        }
    }
}
