using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddSkillPassportAndCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_badge_definitions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    key = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    issuer = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    category = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    badge_key = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    color_theme = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    trigger_type = table.Column<int>(type: "integer", nullable: false),
                    rule_json = table.Column<string>(type: "jsonb", nullable: true),
                    is_repeatable = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.PrimaryKey("PK_tbl_badge_definitions", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_badge_definitions_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_badge_definitions_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_catalog",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    category = table.Column<int>(type: "integer", nullable: false),
                    icon_key = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                    aliases = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    related_roles = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    popularity_score = table.Column<int>(type: "integer", nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    source = table.Column<int>(type: "integer", nullable: false),
                    submitted_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    distinct_user_count = table.Column<int>(type: "integer", nullable: false),
                    canonical_skill_id = table.Column<Guid>(type: "uuid", nullable: true),
                    approved_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    approved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    rejection_reason = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_skill_catalog", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_skill_catalog_tbl_skill_catalog_canonical_skill_id",
                        column: x => x.canonical_skill_id,
                        principalTable: "tbl_skill_catalog",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_catalog_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_catalog_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_passports",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    learner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    public_handle = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    title_badge = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    is_verified = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    is_public = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    contests_count = table.Column<int>(type: "integer", nullable: false),
                    awards_count = table.Column<int>(type: "integer", nullable: false),
                    institute_rank = table.Column<int>(type: "integer", nullable: true),
                    total_points = table.Column<int>(type: "integer", nullable: false),
                    monthly_growth_percent = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_skill_passports", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_skill_passports_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passports_tbl_learners_learner_id",
                        column: x => x.learner_id,
                        principalTable: "tbl_learners",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passports_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passports_tbl_users_user_id1",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tbl_learner_badges",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_passport_id = table.Column<Guid>(type: "uuid", nullable: false),
                    badge_definition_id = table.Column<Guid>(type: "uuid", nullable: false),
                    earned_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    source_type = table.Column<int>(type: "integer", nullable: false),
                    source_id = table.Column<Guid>(type: "uuid", nullable: true),
                    award_key = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false, defaultValue: "once"),
                    period_key = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    custom_title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    custom_issuer = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    credential_id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    credential_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    is_visible_on_passport = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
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
                    table.PrimaryKey("PK_tbl_learner_badges", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_learner_badges_tbl_badge_definitions_badge_definition_id",
                        column: x => x.badge_definition_id,
                        principalTable: "tbl_badge_definitions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_learner_badges_tbl_skill_passports_skill_passport_id",
                        column: x => x.skill_passport_id,
                        principalTable: "tbl_skill_passports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_learner_badges_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learner_badges_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_passport_achievements",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_passport_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    category = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    achieved_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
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
                    table.PrimaryKey("PK_tbl_skill_passport_achievements", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_achievements_tbl_skill_passports_skill_p~",
                        column: x => x.skill_passport_id,
                        principalTable: "tbl_skill_passports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_achievements_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_achievements_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_passport_performance_points",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_passport_id = table.Column<Guid>(type: "uuid", nullable: false),
                    period_label = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    recorded_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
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
                    table.PrimaryKey("PK_tbl_skill_passport_performance_points", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_performance_points_tbl_skill_passports_s~",
                        column: x => x.skill_passport_id,
                        principalTable: "tbl_skill_passports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_performance_points_tbl_users_created_by_~",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_performance_points_tbl_users_updated_by_~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_passport_proficiencies",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_passport_id = table.Column<Guid>(type: "uuid", nullable: false),
                    domain_name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    percentage = table.Column<int>(type: "integer", nullable: false),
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
                    table.PrimaryKey("PK_tbl_skill_passport_proficiencies", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_proficiencies_tbl_skill_passports_skill_~",
                        column: x => x.skill_passport_id,
                        principalTable: "tbl_skill_passports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_proficiencies_tbl_users_created_by_user_~",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_proficiencies_tbl_users_updated_by_user_~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_skill_passport_skills",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_passport_id = table.Column<Guid>(type: "uuid", nullable: false),
                    category = table.Column<int>(type: "integer", nullable: false),
                    skill_name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    icon_key = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                    is_verified = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    source = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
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
                    table.PrimaryKey("PK_tbl_skill_passport_skills", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_skills_tbl_skill_passports_skill_passpor~",
                        column: x => x.skill_passport_id,
                        principalTable: "tbl_skill_passports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_skills_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_skill_passport_skills_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 203, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Verified skill passport, certifications and skill graph", 3, "Award", false, 2, "Skill Passport", 1, null, new[] { 1, 2, 3 }, "/students/skill-passport", null });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[] { 29, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 203, new[] { 1, 2, 3 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_badge_definitions_created_by",
                table: "tbl_badge_definitions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_badge_definitions_key",
                table: "tbl_badge_definitions",
                column: "key",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_badge_definitions_type_display_order",
                table: "tbl_badge_definitions",
                columns: new[] { "type", "display_order" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_badge_definitions_updated_by",
                table: "tbl_badge_definitions",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learner_badges_badge_definition_id",
                table: "tbl_learner_badges",
                column: "badge_definition_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_badges_created_by",
                table: "tbl_learner_badges",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_badges_credential_id",
                table: "tbl_learner_badges",
                column: "credential_id",
                unique: true,
                filter: "credential_id IS NOT NULL AND is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_badges_skill_passport_id_badge_definition_id_aw~",
                table: "tbl_learner_badges",
                columns: new[] { "skill_passport_id", "badge_definition_id", "award_key" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_badges_skill_passport_id_display_order_earned_at",
                table: "tbl_learner_badges",
                columns: new[] { "skill_passport_id", "display_order", "earned_at" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learner_badges_updated_by",
                table: "tbl_learner_badges",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_skill_catalog_canonical_skill_id",
                table: "tbl_skill_catalog",
                column: "canonical_skill_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_category",
                table: "tbl_skill_catalog",
                column: "category");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_created_by",
                table: "tbl_skill_catalog",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_name",
                table: "tbl_skill_catalog",
                column: "name",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_status_popularity_score",
                table: "tbl_skill_catalog",
                columns: new[] { "status", "popularity_score" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_updated_by",
                table: "tbl_skill_catalog",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_achievements_created_by",
                table: "tbl_skill_passport_achievements",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_achievements_skill_passport_id_display_o~",
                table: "tbl_skill_passport_achievements",
                columns: new[] { "skill_passport_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_achievements_updated_by",
                table: "tbl_skill_passport_achievements",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_performance_points_created_by",
                table: "tbl_skill_passport_performance_points",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_performance_points_skill_passport_id_dis~",
                table: "tbl_skill_passport_performance_points",
                columns: new[] { "skill_passport_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_performance_points_updated_by",
                table: "tbl_skill_passport_performance_points",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_proficiencies_created_by",
                table: "tbl_skill_passport_proficiencies",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_proficiencies_skill_passport_id_domain_n~",
                table: "tbl_skill_passport_proficiencies",
                columns: new[] { "skill_passport_id", "domain_name" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_proficiencies_updated_by",
                table: "tbl_skill_passport_proficiencies",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_skills_created_by",
                table: "tbl_skill_passport_skills",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_skills_skill_passport_id_category_skill_~",
                table: "tbl_skill_passport_skills",
                columns: new[] { "skill_passport_id", "category", "skill_name" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_skills_updated_by",
                table: "tbl_skill_passport_skills",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passports_created_by",
                table: "tbl_skill_passports",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_skill_passports_learner_id",
                table: "tbl_skill_passports",
                column: "learner_id",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passports_public_handle",
                table: "tbl_skill_passports",
                column: "public_handle",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passports_updated_by",
                table: "tbl_skill_passports",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_skill_passports_user_id",
                table: "tbl_skill_passports",
                column: "user_id",
                unique: true,
                filter: "is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_learner_badges");

            migrationBuilder.DropTable(
                name: "tbl_skill_catalog");

            migrationBuilder.DropTable(
                name: "tbl_skill_passport_achievements");

            migrationBuilder.DropTable(
                name: "tbl_skill_passport_performance_points");

            migrationBuilder.DropTable(
                name: "tbl_skill_passport_proficiencies");

            migrationBuilder.DropTable(
                name: "tbl_skill_passport_skills");

            migrationBuilder.DropTable(
                name: "tbl_badge_definitions");

            migrationBuilder.DropTable(
                name: "tbl_skill_passports");

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 29);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 203);
        }
    }
}
