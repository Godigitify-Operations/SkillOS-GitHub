using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddOnboardingCatalogTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "assessment_status",
                table: "tbl_learners",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "course_id",
                table: "tbl_learners",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "custom_course",
                table: "tbl_learners",
                type: "character varying(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "custom_institution",
                table: "tbl_learners",
                type: "character varying(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "custom_role",
                table: "tbl_learners",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "education_stage",
                table: "tbl_learners",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "institution_id",
                table: "tbl_learners",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "learning_language",
                table: "tbl_learners",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "onboarding_completed_at",
                table: "tbl_learners",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "target_role_id",
                table: "tbl_learners",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "tbl_courses",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    stage = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_courses", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_courses_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_courses_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institutions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    short_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    state = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    city = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    aliases = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institutions", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institutions_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institutions_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_tech_roles",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    category = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_tech_roles", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_tech_roles_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_tech_roles_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_course_id",
                table: "tbl_learners",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_institution_id",
                table: "tbl_learners",
                column: "institution_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_target_role_id",
                table: "tbl_learners",
                column: "target_role_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_created_by",
                table: "tbl_courses",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_name",
                table: "tbl_courses",
                column: "name");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_stage",
                table: "tbl_courses",
                column: "stage");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_updated_by",
                table: "tbl_courses",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institutions_created_by",
                table: "tbl_institutions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institutions_name",
                table: "tbl_institutions",
                column: "name");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institutions_short_name",
                table: "tbl_institutions",
                column: "short_name");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institutions_updated_by",
                table: "tbl_institutions",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_tech_roles_category",
                table: "tbl_tech_roles",
                column: "category");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_tech_roles_created_by",
                table: "tbl_tech_roles",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_tech_roles_title",
                table: "tbl_tech_roles",
                column: "title");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_tech_roles_updated_by",
                table: "tbl_tech_roles",
                column: "updated_by");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learners_tbl_courses_course_id",
                table: "tbl_learners",
                column: "course_id",
                principalTable: "tbl_courses",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learners_tbl_institutions_institution_id",
                table: "tbl_learners",
                column: "institution_id",
                principalTable: "tbl_institutions",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_learners_tbl_tech_roles_target_role_id",
                table: "tbl_learners",
                column: "target_role_id",
                principalTable: "tbl_tech_roles",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learners_tbl_courses_course_id",
                table: "tbl_learners");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learners_tbl_institutions_institution_id",
                table: "tbl_learners");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_learners_tbl_tech_roles_target_role_id",
                table: "tbl_learners");

            migrationBuilder.DropTable(
                name: "tbl_courses");

            migrationBuilder.DropTable(
                name: "tbl_institutions");

            migrationBuilder.DropTable(
                name: "tbl_tech_roles");

            migrationBuilder.DropIndex(
                name: "ix_tbl_learners_course_id",
                table: "tbl_learners");

            migrationBuilder.DropIndex(
                name: "ix_tbl_learners_institution_id",
                table: "tbl_learners");

            migrationBuilder.DropIndex(
                name: "ix_tbl_learners_target_role_id",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "assessment_status",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "course_id",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "custom_course",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "custom_institution",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "custom_role",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "education_stage",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "institution_id",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "learning_language",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "onboarding_completed_at",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "target_role_id",
                table: "tbl_learners");
        }
    }
}
