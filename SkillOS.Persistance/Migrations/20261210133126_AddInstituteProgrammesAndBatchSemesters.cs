using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteProgrammesAndBatchSemesters : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "semester",
                table: "tbl_student_invitations",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "cohort_id",
                table: "tbl_programme_courses",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "semester",
                table: "tbl_mentor_invitations",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<List<int>>(
                name: "semesters",
                table: "tbl_cohorts",
                type: "integer[]",
                nullable: false,
                defaultValueSql: "'{}'::integer[]");

            migrationBuilder.Sql(
                "UPDATE tbl_cohorts SET semesters = ARRAY[current_semester] WHERE current_semester IS NOT NULL AND cardinality(semesters) = 0;");

            migrationBuilder.AddColumn<int>(
                name: "semester",
                table: "tbl_cohort_mentors",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "semester",
                table: "tbl_cohort_members",
                type: "integer",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 402,
                column: "display_order",
                value: 3);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 403,
                column: "display_order",
                value: 4);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 404,
                column: "display_order",
                value: 6);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 405,
                column: "display_order",
                value: 7);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 406,
                column: "display_order",
                value: 8);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 407,
                column: "display_order",
                value: 9);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 408,
                column: "display_order",
                value: 5);

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 409, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage degree programmes offered by the institute", 2, "GraduationCap", false, 4, "Programmes", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/programmes", null });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 44, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 409, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 45, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 409, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 46, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 409, new[] { 1 }, new Guid("5a8d1c73-9e42-4b6f-a315-7c2e9f04b618"), null, null }
                });

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programme_courses_cohort_id",
                table: "tbl_programme_courses",
                column: "cohort_id");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_programme_courses_tbl_cohorts_cohort_id",
                table: "tbl_programme_courses",
                column: "cohort_id",
                principalTable: "tbl_cohorts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_programme_courses_tbl_cohorts_cohort_id",
                table: "tbl_programme_courses");

            migrationBuilder.DropIndex(
                name: "ix_tbl_programme_courses_cohort_id",
                table: "tbl_programme_courses");

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 44);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 45);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 46);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 409);

            migrationBuilder.DropColumn(
                name: "semester",
                table: "tbl_student_invitations");

            migrationBuilder.DropColumn(
                name: "cohort_id",
                table: "tbl_programme_courses");

            migrationBuilder.DropColumn(
                name: "semester",
                table: "tbl_mentor_invitations");

            migrationBuilder.DropColumn(
                name: "semesters",
                table: "tbl_cohorts");

            migrationBuilder.DropColumn(
                name: "semester",
                table: "tbl_cohort_mentors");

            migrationBuilder.DropColumn(
                name: "semester",
                table: "tbl_cohort_members");

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 402,
                column: "display_order",
                value: 2);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 403,
                column: "display_order",
                value: 3);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 404,
                column: "display_order",
                value: 5);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 405,
                column: "display_order",
                value: 6);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 406,
                column: "display_order",
                value: 7);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 407,
                column: "display_order",
                value: 8);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 408,
                column: "display_order",
                value: 4);
        }
    }
}
