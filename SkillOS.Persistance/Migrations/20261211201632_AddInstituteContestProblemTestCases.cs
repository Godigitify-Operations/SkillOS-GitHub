using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteContestProblemTestCases : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "setup_sql",
                table: "tbl_institute_contest_problems",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "tbl_institute_contest_participants",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_problem_test_cases",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    problem_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    input = table.Column<string>(type: "text", nullable: true),
                    expected_output = table.Column<string>(type: "text", nullable: false),
                    is_hidden = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    points_weight = table.Column<int>(type: "integer", nullable: false, defaultValue: 10),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_problem_test_cases", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problem_test_cases_tbl_institute_cont~",
                        column: x => x.problem_id,
                        principalTable: "tbl_institute_contest_problems",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problem_test_cases_tbl_users_created_~",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_problem_test_cases_tbl_users_updated_~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 206, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Interactive code editor, compiler, and problem practice", 6, "Code2", false, 2, "Code Studio", 1, null, new[] { 1 }, "/code-studio", null });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 47, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 206, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 48, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 206, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null }
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problem_test_cases_created_by",
                table: "tbl_institute_contest_problem_test_cases",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problem_test_cases_problem_id_order_i~",
                table: "tbl_institute_contest_problem_test_cases",
                columns: new[] { "problem_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_problem_test_cases_updated_by",
                table: "tbl_institute_contest_problem_test_cases",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_institute_contest_problem_test_cases");

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 47);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 48);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 206);

            migrationBuilder.DropColumn(
                name: "setup_sql",
                table: "tbl_institute_contest_problems");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "tbl_institute_contest_participants");
        }
    }
}
