using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddCareerRoadmaps : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_career_roadmaps",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tech_role_id = table.Column<Guid>(type: "uuid", nullable: true),
                    role_title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    is_default = table.Column<bool>(type: "boolean", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_career_roadmaps", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmaps_tbl_tech_roles_tech_role_id",
                        column: x => x.tech_role_id,
                        principalTable: "tbl_tech_roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmaps_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmaps_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_career_roadmap_stages",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    career_roadmap_id = table.Column<Guid>(type: "uuid", nullable: false),
                    order = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    skill_keywords = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    search_query = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    cta_href = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    course_detail_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_career_roadmap_stages", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmap_stages_tbl_career_roadmaps_career_roadma~",
                        column: x => x.career_roadmap_id,
                        principalTable: "tbl_career_roadmaps",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmap_stages_tbl_courses_detail_course_detail_~",
                        column: x => x.course_detail_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmap_stages_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_career_roadmap_stages_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmap_stages_career_roadmap_id_order",
                table: "tbl_career_roadmap_stages",
                columns: new[] { "career_roadmap_id", "order" });

            migrationBuilder.CreateIndex(
                name: "ix_tbl_career_roadmap_stages_course_detail_id",
                table: "tbl_career_roadmap_stages",
                column: "course_detail_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmap_stages_created_by",
                table: "tbl_career_roadmap_stages",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmap_stages_updated_by",
                table: "tbl_career_roadmap_stages",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmaps_created_by",
                table: "tbl_career_roadmaps",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmaps_is_default",
                table: "tbl_career_roadmaps",
                column: "is_default");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmaps_role_title",
                table: "tbl_career_roadmaps",
                column: "role_title");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_career_roadmaps_tech_role_id",
                table: "tbl_career_roadmaps",
                column: "tech_role_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_career_roadmaps_updated_by",
                table: "tbl_career_roadmaps",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_career_roadmap_stages");

            migrationBuilder.DropTable(
                name: "tbl_career_roadmaps");
        }
    }
}
