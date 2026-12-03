using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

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
                        name: "FK_tbl_skill_catalog_tbl_users_approved_by_user_id",
                        column: x => x.approved_by_user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_skill_catalog_tbl_users_submitted_by_user_id",
                        column: x => x.submitted_by_user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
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
                    is_verified = table.Column<bool>(type: "boolean", nullable: false),
                    is_public = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.CheckConstraint("ck_tbl_skill_passports_public_handle_lowercase", "public_handle = lower(public_handle)");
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
                        onDelete: ReferentialAction.Restrict);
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
                    is_visible_on_passport = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.CheckConstraint("ck_tbl_skill_passport_performance_points_score_range", "score >= 0 AND score <= 100");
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
                    table.CheckConstraint("ck_tbl_skill_passport_proficiencies_percentage_range", "percentage >= 0 AND percentage <= 100");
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
                table: "tbl_badge_definitions",
                columns: new[] { "id", "badge_key", "category", "color_theme", "created_at", "created_by", "description", "display_order", "is_active", "is_deleted", "is_repeatable", "issuer", "key", "rule_json", "title", "trigger_type", "type", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { new Guid("b0000000-0000-0000-0000-000000000001"), "trophy", "Contests", "amber", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Finished in the top 5 of a rated SkillOS coding contest.", 1, true, false, true, "Techlearns", "elite_champion", null, "Elite Champion", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000002"), "code", "Web & APIs", "purple", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Completed graded Web & APIs labs with at least 80% accuracy.", 2, true, false, false, "Techlearns", "api_specialist", null, "API Specialist", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000003"), "layers", "Databases", "blue", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Completed SQL, indexing, and data modeling labs with mastery.", 3, true, false, false, "Techlearns", "database_pro", null, "Database Pro", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000004"), "cloud", "Cloud & DevOps", "green", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Completed Cloud & DevOps deployment and containerization labs.", 4, true, false, false, "Techlearns", "cloud_ready", null, "Cloud Ready", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000005"), "trophy", "DSA", "amber", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Solved 25+ algorithmic challenges across core DSA patterns.", 5, true, false, false, "Techlearns", "dsa_solver", null, "DSA Problem Solver", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000006"), "layers", "System Design", "purple", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Completed System Design evaluations with >= 75% proficiency.", 6, true, false, false, "Techlearns", "system_architect", null, "System Architect", 1, 1, null, null },
                    { new Guid("b0000000-0000-0000-0000-000000000007"), "shield", "Courses", "green", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Successfully completed all modules, labs, and assessments in a Techlearns course.", 7, true, false, true, "Techlearns", "course_completed", null, "Course Completion Certificate", 1, 2, null, null }
                });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[] { 203, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Verified skill passport, certifications and skill graph", 3, "Award", false, 2, "Skill Passport", 1, null, new[] { 1, 2, 3 }, "/students/skill-passport", null });

            migrationBuilder.InsertData(
                table: "tbl_skill_catalog",
                columns: new[] { "id", "aliases", "approved_at", "approved_by_user_id", "canonical_skill_id", "category", "created_at", "created_by", "display_order", "distinct_user_count", "icon_key", "is_active", "is_deleted", "name", "popularity_score", "rejection_reason", "related_roles", "source", "status", "submitted_by_user_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { new Guid("c0000000-0000-0000-0000-000000000001"), "py,python3", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 1, 0, "python", true, false, "Python", 98, null, "Backend,AI,Machine Learning,Data,Full-Stack,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000002"), "js,ecmascript,es6", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 2, 0, "javascript", true, false, "JavaScript", 97, null, "Frontend,Full-Stack,Backend,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000003"), "ts", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 3, 0, "typescript", true, false, "TypeScript", 95, null, "Frontend,Full-Stack,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000004"), "jdk,jvm,core java", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 4, 0, "java", true, false, "Java", 94, null, "Backend,Enterprise,Android,Full-Stack,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000005"), "cpp,c plus plus", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 5, 0, "cplusplus", true, false, "C++", 92, null, "SDE,Competitive,Embedded,Systems", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000006"), "csharp,dotnet", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 6, 0, "csharp", true, false, "C#", 88, null, "Backend,Enterprise,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000007"), "golang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 7, 0, "go", true, false, "Go", 86, null, "Backend,Cloud,DevOps,SRE,Microservices", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000008"), "rustlang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 8, 0, "rust", true, false, "Rust", 80, null, "Systems,Backend,Blockchain,Embedded", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000009"), "clang,ansi c", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 9, 0, "c", true, false, "C", 84, null, "Embedded,Systems,IoT,SDE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000010"), "kt", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 10, 0, "kotlin", true, false, "Kotlin", 82, null, "Android,Mobile,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000011"), "swiftui", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 11, 0, "swift", true, false, "Swift", 79, null, "iOS,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000012"), "rb,rails", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 12, 0, "ruby", true, false, "Ruby", 70, null, "Full-Stack,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000013"), "php8", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 13, 0, "php", true, false, "PHP", 72, null, "Backend,Full-Stack,Web", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000014"), "jvm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 14, 0, "scala", true, false, "Scala", 68, null, "Data Engineer,Backend,Big Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000015"), "rlang,rstudio", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 15, 0, "r", true, false, "R", 66, null, "Data Science,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000016"), "shell,zsh,sh", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 16, 0, "bash", true, false, "Bash", 81, null, "DevOps,SRE,Cloud,Linux,Cyber Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000017"), "pwsh,ps1", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 17, 0, "powershell", true, false, "PowerShell", 68, null, "DevOps,Cloud,Windows,Automation", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000018"), "jenkinsfile,jvm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 18, 0, "groovy", true, false, "Groovy", 60, null, "DevOps,Backend,Automation", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000019"), "phoenix,beam,erlang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 19, 0, "elixir", true, false, "Elixir", 62, null, "Backend,Distributed", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000020"), "functional programming,ghc", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 20, 0, "haskell", true, false, "Haskell", 58, null, "SDE,Systems,Research", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000021"), "luajit", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 21, 0, "lua", true, false, "Lua", 60, null, "Embedded,Game,Scripting", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000022"), "perl5", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 22, 0, "perl", true, false, "Perl", 55, null, "Automation,Systems,Linux", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000023"), "simulink,octave", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 23, 0, "matlab", true, false, "MATLAB", 70, null, "Data Science,Research,Embedded", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000024"), "smart contracts,evm,ethereum", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 24, 0, "solidity", true, false, "Solidity", 72, null, "Blockchain,Web3", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000025"), "modular,ai kernel", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 25, 0, "mojo", true, false, "Mojo", 64, null, "AI,Machine Learning,Systems", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000026"), "ziglang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 26, 0, "zig", true, false, "Zig", 58, null, "Systems,Embedded", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000027"), "objc,cocoa", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 27, 0, "objectivec", true, false, "Objective-C", 60, null, "iOS,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000028"), "julialang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 28, 0, "julia", true, false, "Julia", 63, null, "Data Science,Research,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000029"), "fsharp,dotnet", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 29, 0, "fsharp", true, false, "F#", 56, null, "Backend,.NET,Functional", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000030"), "clojurescript,lisp", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 30, 0, "clojure", true, false, "Clojure", 55, null, "Backend,Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000031"), "vb.net,vba", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 31, 0, "vb", true, false, "Visual Basic", 58, null, "Enterprise,.NET,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000032"), "mainframe", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 32, 0, "cobol", true, false, "COBOL", 52, null, "Enterprise,Banking", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000033"), "x86,arm64,asm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 33, 0, "assembly", true, false, "Assembly", 67, null, "Systems,Embedded,Cyber Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000034"), "systemverilog,hdl,fpga", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 34, 0, "verilog", true, false, "Verilog", 66, null, "Embedded,Hardware,VLSI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000035"), "fpga,hdl", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 35, 0, "vhdl", true, false, "VHDL", 62, null, "Embedded,Hardware,VLSI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000036"), "salesforce apex", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 36, 0, "apex", true, false, "Apex", 61, null, "Enterprise,CRM,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000037"), "oracle plsql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 37, 0, "plsql", true, false, "PL/SQL", 69, null, "Backend,Databases,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000038"), "mssql,transact sql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 38, 0, "tsql", true, false, "T-SQL", 68, null, "Backend,Databases,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000039"), "schema definition", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 39, 0, "graphql", true, false, "GraphQL SDL", 60, null, "Backend,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000040"), "regular expressions", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 40, 0, "regex", true, false, "Regex", 76, null, "Backend,Frontend,Data,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000041"), "yml", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 41, 0, "yaml", true, false, "YAML", 78, null, "DevOps,Cloud,Kubernetes", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000042"), "json schema", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 42, 0, "json", true, false, "JSON", 85, null, "Backend,Frontend,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000043"), "xslt,xsd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 43, 0, "xml", true, false, "XML", 68, null, "Enterprise,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000044"), "reactjs,react.js", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 44, 0, "react", true, false, "React", 97, null, "Frontend,Full-Stack,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000045"), "next,nextjs", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 45, 0, "nextjs", true, false, "Next.js", 93, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000046"), "html5", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 46, 0, "html", true, false, "HTML", 96, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000047"), "css3,flexbox,grid", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 47, 0, "css", true, false, "CSS", 95, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000048"), "tailwind,tw", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 48, 0, "tailwindcss", true, false, "Tailwind CSS", 91, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000049"), "angularjs,ng", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 49, 0, "angular", true, false, "Angular", 83, null, "Frontend,Full-Stack,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000050"), "vue,vue3,nuxt", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 50, 0, "vuejs", true, false, "Vue.js", 80, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000051"), "rtk,redux toolkit", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 51, 0, "redux", true, false, "Redux", 84, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000052"), "vitejs", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 52, 0, "vite", true, false, "Vite", 78, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000053"), "sveltekit", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 53, 0, "svelte", true, false, "Svelte", 71, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000054"), "bundler", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 54, 0, "webpack", true, false, "Webpack", 72, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000055"), "scss", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 55, 0, "sass", true, false, "Sass", 75, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000056"), "nuxt,nuxt3", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 56, 0, "nuxtjs", true, false, "Nuxt.js", 73, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000057"), "svelte kit", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 57, 0, "svelte", true, false, "SvelteKit", 69, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000058"), "bs5,twitter bootstrap", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 58, 0, "bootstrap", true, false, "Bootstrap", 82, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000059"), "mui,material design", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 59, 0, "mui", true, false, "Material UI", 81, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000060"), "shadcn ui,radix", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 60, 0, "shadcn", true, false, "shadcn/ui", 83, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000061"), "chakra", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 61, 0, "chakraui", true, false, "Chakra UI", 72, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000062"), "antd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 62, 0, "antdesign", true, false, "Ant Design", 71, null, "Frontend,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000063"), "react query,tanstack", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 63, 0, "reactquery", true, false, "TanStack Query", 82, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000064"), "state management", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 64, 0, "zustand", true, false, "Zustand", 77, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000065"), "atomic state", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 65, 0, "jotai", true, false, "Jotai", 64, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000066"), "react state", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 66, 0, "recoil", true, false, "Recoil", 62, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000067"), "observable state", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 67, 0, "mobx", true, false, "MobX", 65, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000068"), "rhf,forms", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 68, 0, "reacthookform", true, false, "React Hook Form", 79, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000069"), "schema validation", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 69, 0, "zod", true, false, "Zod", 78, null, "Frontend,Full-Stack,TypeScript", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000070"), "motion,animations", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 70, 0, "framermotion", true, false, "Framer Motion", 74, null, "Frontend,UI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000071"), "3d web,webgl", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 71, 0, "threejs", true, false, "Three.js", 71, null, "Frontend,Graphics", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000072"), "shaders,glsl,canvas", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 72, 0, "webgl", true, false, "WebGL", 66, null, "Frontend,Graphics", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000073"), "data visualization,svg", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 73, 0, "d3", true, false, "D3.js", 73, null, "Frontend,Data Visualization", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000074"), "charts", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 74, 0, "chartjs", true, false, "Chart.js", 74, null, "Frontend,Data Visualization", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000075"), "react charts", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 75, 0, "recharts", true, false, "Recharts", 73, null, "Frontend,Data Visualization", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000076"), "dom", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 76, 0, "jquery", true, false, "jQuery", 74, null, "Frontend,Web", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000077"), "astro build", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 77, 0, "astro", true, false, "Astro", 67, null, "Frontend,Static Site", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000078"), "react router,remix run", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 78, 0, "remix", true, false, "Remix", 70, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000079"), "static react", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 79, 0, "gatsby", true, false, "Gatsby", 63, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000080"), "design system,ui components", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 80, 0, "storybook", true, false, "Storybook", 74, null, "Frontend,UI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000081"), "unit testing,js test", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 81, 0, "jest", true, false, "Jest", 81, null, "Frontend,Full-Stack,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000082"), "vite test", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 82, 0, "vitest", true, false, "Vitest", 76, null, "Frontend,Full-Stack,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000083"), "rtl", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 83, 0, "testinglibrary", true, false, "React Testing Library", 75, null, "Frontend,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000084"), "e2e testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 84, 0, "cypress", true, false, "Cypress", 79, null, "Frontend,SDET,QA", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000085"), "ws,socket.io,realtime", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 85, 0, "websockets", true, false, "WebSockets", 80, null, "Frontend,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000086"), "realtime,websockets", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 86, 0, "socketio", true, false, "Socket.IO", 77, null, "Frontend,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000087"), "service worker,offline web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 87, 0, "pwa", true, false, "Progressive Web Apps", 70, null, "Frontend,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000088"), "wasm,rust wasm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 88, 0, "wasm", true, false, "WebAssembly", 64, null, "Frontend,Systems", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000089"), "aria,wcag,accessibility", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 89, 0, "a11y", true, false, "Web Accessibility", 72, null, "Frontend,UI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000090"), "technical seo,meta tags,core web vitals", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 90, 0, "seo", true, false, "SEO", 73, null, "Frontend,Web", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000091"), "http client", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 91, 0, "axios", true, false, "Axios", 80, null, "Frontend,JavaScript", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000092"), "observables,reactive", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 92, 0, "rxjs", true, false, "RxJS", 72, null, "Frontend,Angular", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000093"), "css in js,emotion", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 93, 0, "styledcomponents", true, false, "Styled Components", 71, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000094"), "css tooling", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 94, 0, "postcss", true, false, "PostCSS", 68, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000095"), "bundler", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 95, 0, "parcel", true, false, "Parcel", 61, null, "Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000096"), "monorepo,turbopack", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 96, 0, "turborepo", true, false, "Turborepo", 69, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000097"), "monorepo", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 97, 0, "nx", true, false, "nx", 67, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000098"), "linting,code quality", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 98, 0, "eslint", true, false, "ESLint", 78, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000099"), "formatting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 99, 0, "prettier", true, false, "Prettier", 77, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000100"), "video call,p2p", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 100, 0, "webrtc", true, false, "WebRTC", 70, null, "Frontend,Backend,Streaming", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000101"), "node,nodejs", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 101, 0, "nodejs", true, false, "Node.js", 95, null, "Backend,Full-Stack,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000102"), "express", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 102, 0, "express", true, false, "Express.js", 90, null, "Backend,Full-Stack,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000103"), "spring,java spring", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 103, 0, "springboot", true, false, "Spring Boot", 91, null, "Backend,Enterprise,API,Microservices", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000104"), "python api", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 104, 0, "fastapi", true, false, "FastAPI", 87, null, "Backend,AI,API,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000105"), "drf,python web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 105, 0, "django", true, false, "Django", 85, null, "Backend,Full-Stack,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000106"), "asp.net,dotnet core,aspnet", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 106, 0, "dotnet", true, false, ".NET", 86, null, "Backend,Enterprise,.NET,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000107"), "asp,asp.net core,aspnet,web api", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 107, 0, "dotnet", true, false, "ASP.NET", 88, null, "Backend,Enterprise,.NET,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000108"), "asp.net,mvc,aspnet mvc", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 108, 0, "dotnet", true, false, "ASP.NET MVC", 82, null, "Backend,Enterprise,.NET,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000109"), "asp.net,web api,rest,.net api", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 109, 0, "dotnet", true, false, "ASP.NET Web API", 84, null, "Backend,Enterprise,.NET,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000110"), "php laravel", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 110, 0, "laravel", true, false, "Laravel", 83, null, "Backend,Full-Stack,PHP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000111"), "nest", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 111, 0, "nestjs", true, false, "NestJS", 81, null, "Backend,API,TypeScript", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000112"), "restful,http,openapi,swagger", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 112, 0, "rest", true, false, "REST APIs", 94, null, "Backend,Full-Stack,API,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000113"), "gql,apollo", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 113, 0, "graphql", true, false, "GraphQL", 82, null, "Backend,Frontend,Full-Stack,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000114"), "protobuf", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 114, 0, "grpc", true, false, "gRPC", 76, null, "Backend,Microservices,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000115"), "distributed services", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 115, 0, "microservices", true, false, "Microservices", 88, null, "Backend,Architect,API,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000116"), "apache kafka,event streaming", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 116, 0, "kafka", true, false, "Kafka", 83, null, "Backend,Data Engineer,Microservices", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000117"), "amqp,message queue", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 117, 0, "rabbitmq", true, false, "RabbitMQ", 74, null, "Backend,Microservices", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000118"), "python flask", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 118, 0, "flask", true, false, "Flask", 79, null, "Backend,Python,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000119"), "aspnet core,dotnet core", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 119, 0, "dotnet", true, false, "ASP.NET Core", 85, null, "Backend,Enterprise,.NET,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000120"), "ef core,efcore,orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 120, 0, "dotnet", true, false, "Entity Framework Core", 80, null, "Backend,.NET,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000121"), "realtime dotnet,websockets", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 121, 0, "dotnet", true, false, "SignalR", 70, null, "Backend,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000122"), "dotnet web,wasm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 122, 0, "blazor", true, false, "Blazor", 69, null, "Full-Stack,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000123"), "spring core,spring mvc,di", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 123, 0, "spring", true, false, "Spring Framework", 85, null, "Backend,Java,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000124"), "oauth,jwt spring", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 124, 0, "spring", true, false, "Spring Security", 79, null, "Backend,Java,Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000125"), "jpa,java orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 125, 0, "hibernate", true, false, "Hibernate", 81, null, "Backend,Java,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000126"), "pom.xml,java build", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 126, 0, "maven", true, false, "Maven", 79, null, "Backend,Java,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000127"), "build tool,groovy dsl", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 127, 0, "gradle", true, false, "Gradle", 78, null, "Backend,Java,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000128"), "drf,django api", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 128, 0, "django", true, false, "Django REST Framework", 82, null, "Backend,Python,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000129"), "python orm,alembic", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 129, 0, "sqlalchemy", true, false, "SQLAlchemy", 76, null, "Backend,Python,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000130"), "task queue,async python", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 130, 0, "celery", true, false, "Celery", 74, null, "Backend,Python,Distributed", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000131"), "data validation,fastapi", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 131, 0, "pydantic", true, false, "Pydantic", 75, null, "Backend,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000132"), "node framework", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 132, 0, "fastify", true, false, "Fastify", 71, null, "Backend,Node.js,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000133"), "prisma client,typescript orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 133, 0, "prisma", true, false, "Prisma ORM", 77, null, "Backend,Full-Stack,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000134"), "node orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 134, 0, "sequelize", true, false, "Sequelize", 72, null, "Backend,Node.js,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000135"), "nestjs orm,typescript orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 135, 0, "typeorm", true, false, "TypeORM", 73, null, "Backend,Node.js,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000136"), "typescript sql orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 136, 0, "drizzle", true, false, "Drizzle ORM", 72, null, "Backend,Full-Stack,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000137"), "php framework", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 137, 0, "symfony", true, false, "Symfony", 67, null, "Backend,PHP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000138"), "php mvc", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 138, 0, "codeigniter", true, false, "CodeIgniter", 65, null, "Backend,PHP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000139"), "ror,active record", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 139, 0, "rails", true, false, "Ruby on Rails", 74, null, "Backend,Full-Stack,Ruby", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000140"), "gin gonic,golang web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 140, 0, "go", true, false, "Gin", 75, null, "Backend,Go,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000141"), "gofiber,golang web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 141, 0, "go", true, false, "Fiber", 69, null, "Backend,Go,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000142"), "labstack echo,golang", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 142, 0, "go", true, false, "Echo", 67, null, "Backend,Go", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000143"), "actix,rust web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 143, 0, "rust", true, false, "Actix Web", 64, null, "Backend,Rust", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000144"), "tokio axum,rust web", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 144, 0, "rust", true, false, "Axum", 64, null, "Backend,Rust", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000145"), "graphql server", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 145, 0, "apollo", true, false, "Apollo Server", 72, null, "Backend,API,GraphQL", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000146"), "typescript rpc", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 146, 0, "trpc", true, false, "tRPC", 71, null, "Full-Stack,TypeScript,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000147"), "oidc,openid connect,sso", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 147, 0, "oauth", true, false, "OAuth 2.0", 82, null, "Backend,Security,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000148"), "json web token,auth", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 148, 0, "jwt", true, false, "JWT", 85, null, "Backend,Full-Stack,Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000149"), "iam,sso,identity", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 149, 0, "keycloak", true, false, "Keycloak", 69, null, "Backend,Security,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000150"), "openapi,api docs,redoc", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 150, 0, "swagger", true, false, "Swagger / OpenAPI", 83, null, "Backend,API,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000151"), "kong,aws api gateway,envoy", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 151, 0, "apigateway", true, false, "API Gateway", 78, null, "Backend,Cloud,Microservices", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000152"), "enterprise integration", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 152, 0, "apache", true, false, "Apache Camel", 60, null, "Backend,Enterprise,Java", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000153"), "job queue,node queue", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 153, 0, "redis", true, false, "BullMQ", 68, null, "Backend,Node.js,Redis", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000154"), "aws lambda,faas,edge functions", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 154, 0, "serverless", true, false, "Serverless", 78, null, "Backend,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000155"), "event driven,callbacks", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 155, 0, "webhooks", true, false, "Webhooks", 77, null, "Backend,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000156"), "throttling,token bucket", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 156, 0, "ratelimit", true, false, "Rate Limiting", 74, null, "Backend,System Design", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000157"), "redis cache,memcached,cdn", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 157, 0, "caching", true, false, "Caching", 82, null, "Backend,System Design", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000158"), "in-memory cache", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 158, 0, "memcached", true, false, "Memcached", 66, null, "Backend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000159"), "kotlin backend", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 159, 0, "kotlin", true, false, "Ktor", 65, null, "Backend,Kotlin", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000160"), "java cloud native", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 160, 0, "quarkus", true, false, "Quarkus", 64, null, "Backend,Java,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000161"), "java microservices", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 161, 0, "micronaut", true, false, "Micronaut", 61, null, "Backend,Java", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000162"), "rn,expo", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 162, 0, "react", true, false, "React Native", 88, null, "Mobile,Cross-Platform,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000163"), "dart,flutter", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 163, 0, "flutter", true, false, "Flutter", 87, null, "Mobile,Cross-Platform", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000164"), "android,jetpack compose", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 164, 0, "android", true, false, "Android SDK", 85, null, "Android,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000165"), "ios,uikit,xcode", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 165, 0, "swift", true, false, "SwiftUI", 80, null, "iOS,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000166"), "flutter dart", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 166, 0, "dart", true, false, "Dart", 78, null, "Mobile,Cross-Platform", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000167"), "compose", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 167, 0, "android", true, false, "Jetpack Compose", 77, null, "Android,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000168"), "android development,apk,aab", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 168, 0, "android", true, false, "Android", 87, null, "Mobile,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000169"), "ios,iphone,ipad", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 169, 0, "apple", true, false, "iOS Development", 82, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000170"), "expo router,react native expo", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 170, 0, "expo", true, false, "Expo", 80, null, "Mobile,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000171"), "storyboard,auto layout", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 171, 0, "apple", true, false, "UIKit", 72, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000172"), "ios ide,instruments", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 172, 0, "xcode", true, false, "Xcode", 76, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000173"), "gradle android,adb", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 173, 0, "androidstudio", true, false, "Android Studio", 81, null, "Mobile,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000174"), "kmp,kmm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 174, 0, "kotlin", true, false, "Kotlin Multiplatform", 71, null, "Mobile,Cross-Platform", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000175"), "room db,android sqlite", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 175, 0, "android", true, false, "Room Database", 72, null, "Mobile,Android,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000176"), "okhttp,android rest", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 176, 0, "android", true, false, "Retrofit", 74, null, "Mobile,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000177"), "dependency injection android", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 177, 0, "android", true, false, "Dagger / Hilt", 70, null, "Mobile,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000178"), "swiftdata,ios persistence", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 178, 0, "apple", true, false, "Core Data", 68, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000179"), "swift combine,reactive ios", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 179, 0, "apple", true, false, "Combine", 66, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000180"), "capacitor,hybrid mobile", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 180, 0, "ionic", true, false, "Ionic", 68, null, "Mobile,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000181"), "hybrid web mobile", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 181, 0, "capacitor", true, false, "Capacitor", 66, null, "Mobile,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000182"), "xamarin,cross platform", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 182, 0, "dotnet", true, false, ".NET MAUI", 68, null, "Mobile,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000183"), "flutter state management,provider", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 183, 0, "flutter", true, false, "Bloc / Riverpod", 73, null, "Mobile,Flutter", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000184"), "flutter getx", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 184, 0, "flutter", true, false, "GetX", 67, null, "Mobile,Flutter", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000185"), "fcm,apns,onesignal", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 185, 0, "firebase", true, false, "Push Notifications", 72, null, "Mobile,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000186"), "ssl pinning,keystore,keychain", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 186, 0, "security", true, false, "Mobile App Security", 67, null, "Mobile,Cyber Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000187"), "testflight,app store connect", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 187, 0, "apple", true, false, "App Store Deployment", 66, null, "Mobile,iOS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000188"), "play store release", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 188, 0, "android", true, false, "Google Play Console", 67, null, "Mobile,Android", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000189"), "augmented reality mobile", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 189, 0, "ar", true, false, "ARCore / ARKit", 62, null, "Mobile,Graphics", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000190"), "react native tailwind", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 190, 0, "tailwindcss", true, false, "NativeWind", 68, null, "Mobile,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000191"), "tsql,plsql,rdbms", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 191, 0, "sql", true, false, "SQL", 97, null, "Backend,Full-Stack,Data,Analyst,SDE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000192"), "postgres,pg,psql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 192, 0, "postgresql", true, false, "PostgreSQL", 94, null, "Backend,Full-Stack,Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000193"), "mariadb", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 193, 0, "mysql", true, false, "MySQL", 92, null, "Backend,Full-Stack,Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000194"), "mongo,nosql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 194, 0, "mongodb", true, false, "MongoDB", 91, null, "Full-Stack,Backend,MERN", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000195"), "cache,in-memory", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 195, 0, "redis", true, false, "Redis", 88, null, "Backend,System Design,Cloud,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000196"), "embedded db", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 196, 0, "sqlite", true, false, "SQLite", 79, null, "Mobile,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000197"), "elk,opensearch", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 197, 0, "elasticsearch", true, false, "Elasticsearch", 77, null, "Backend,Data,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000198"), "pyspark,spark", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 198, 0, "spark", true, false, "Apache Spark", 82, null, "Data Engineer,Big Data,Data Science", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000199"), "bi,dax", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 199, 0, "powerbi", true, false, "Power BI", 80, null, "Data Analyst,Business Intelligence", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000200"), "bi,visualization", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 200, 0, "tableau", true, false, "Tableau", 76, null, "Data Analyst,Business Intelligence", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000201"), "data warehouse", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 201, 0, "snowflake", true, false, "Snowflake", 75, null, "Data Engineer,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000202"), "orm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 202, 0, "prisma", true, false, "Prisma", 78, null, "Full-Stack,Backend,TypeScript", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000203"), "mssql,sql server,ssms", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 203, 0, "mssql", true, false, "Microsoft SQL Server", 83, null, "Backend,Databases,Enterprise,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000204"), "oracle db,rdbms", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 204, 0, "oracle", true, false, "Oracle Database", 78, null, "Backend,Databases,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000205"), "mysql fork", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 205, 0, "mariadb", true, false, "MariaDB", 75, null, "Backend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000206"), "aws dynamodb,nosql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 206, 0, "aws", true, false, "DynamoDB", 78, null, "Backend,Cloud,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000207"), "wide column nosql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 207, 0, "cassandra", true, false, "Apache Cassandra", 72, null, "Data Engineer,Backend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000208"), "graph database,cypher", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 208, 0, "neo4j", true, false, "Neo4j", 71, null, "Databases,Backend,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000209"), "cloud firestore,nosql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 209, 0, "firebase", true, false, "Firestore", 76, null, "Mobile,Frontend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000210"), "postgres baas,auth", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 210, 0, "supabase", true, false, "Supabase", 79, null, "Full-Stack,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000211"), "distributed sql", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 211, 0, "cockroachdb", true, false, "CockroachDB", 66, null, "Backend,Databases,Distributed", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000212"), "olap,columnar analytics", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 212, 0, "clickhouse", true, false, "ClickHouse", 69, null, "Data Engineer,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000213"), "embedded analytics", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 213, 0, "duckdb", true, false, "DuckDB", 68, null, "Data Science,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000214"), "time series db", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 214, 0, "influxdb", true, false, "InfluxDB", 65, null, "DevOps,IoT,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000215"), "time series postgres", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 215, 0, "postgresql", true, false, "TimescaleDB", 64, null, "Databases,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000216"), "google bigquery,data warehouse", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 216, 0, "gcp", true, false, "BigQuery", 76, null, "Data Engineer,Data Analyst,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000217"), "aws redshift,warehouse", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 217, 0, "aws", true, false, "Amazon Redshift", 72, null, "Data Engineer,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000218"), "delta lake,lakehouse,spark", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 218, 0, "databricks", true, false, "Databricks", 77, null, "Data Engineer,Data Science,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000219"), "hdfs,mapreduce,hive", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 219, 0, "hadoop", true, false, "Apache Hadoop", 73, null, "Data Engineer,Big Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000220"), "hiveql,big data", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 220, 0, "hive", true, false, "Apache Hive", 68, null, "Data Engineer,Big Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000221"), "workflow orchestration,dags", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 221, 0, "airflow", true, false, "Apache Airflow", 77, null, "Data Engineer,MLOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000222"), "data build tool,analytics engineering", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 222, 0, "dbt", true, false, "dbt", 74, null, "Data Engineer,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000223"), "stream processing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 223, 0, "flink", true, false, "Apache Flink", 66, null, "Data Engineer,Streaming", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000224"), "event streaming", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 224, 0, "kafka", true, false, "Apache Kafka Streams", 70, null, "Data Engineer,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000225"), "data pipelines,data ingestion", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 225, 0, "etl", true, false, "ETL / ELT Pipelines", 80, null, "Data Engineer,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000226"), "star schema,olap,oltp", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 226, 0, "datawarehouse", true, false, "Data Warehousing", 78, null, "Data Engineer,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000227"), "erd,schema design,normalization", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 227, 0, "datamodeling", true, false, "Data Modeling", 80, null, "Backend,Databases,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000228"), "query optimization,explain analyze,btree", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 228, 0, "postgresql", true, false, "Database Indexing & Optimization", 79, null, "Backend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000229"), "mongodb odm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 229, 0, "mongodb", true, false, "Mongoose", 77, null, "Backend,Node.js,MongoDB", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000230"), "lookml,bi", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 230, 0, "looker", true, false, "Looker", 67, null, "Data Analyst,BI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000231"), "bi dashboard", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 231, 0, "superset", true, false, "Apache Superset", 66, null, "Data Analyst,BI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000232"), "pivot tables,vlookup,power query", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 232, 0, "excel", true, false, "Excel (Advanced)", 84, null, "Data Analyst,Business", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000233"), "formulas,apps script", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 233, 0, "sheets", true, false, "Google Sheets", 75, null, "Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000234"), "db migrations", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 234, 0, "flyway", true, false, "Liquibase / Flyway", 69, null, "Backend,DevOps,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000235"), "object storage,s3 compatible", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 235, 0, "minio", true, false, "MinIO", 66, null, "Cloud,DevOps,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000236"), "s3,object storage", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 236, 0, "aws", true, false, "Amazon S3", 84, null, "Cloud,Backend,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000237"), "ml,supervised learning", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 237, 0, "ml", true, false, "Machine Learning", 93, null, "AI,Machine Learning,Data Scientist", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000238"), "neural networks,cnn,rnn", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 238, 0, "dl", true, false, "Deep Learning", 88, null, "AI,Computer Vision,NLP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000239"), "torch", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 239, 0, "pytorch", true, false, "PyTorch", 90, null, "AI,Machine Learning,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000240"), "tf,keras", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 240, 0, "tensorflow", true, false, "TensorFlow", 87, null, "AI,Machine Learning,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000241"), "sklearn", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 241, 0, "scikitlearn", true, false, "Scikit-learn", 86, null, "Machine Learning,Data Scientist", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000242"), "dataframe", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 242, 0, "pandas", true, false, "Pandas", 91, null, "Data Scientist,Data Analyst,Data Engineer,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000243"), "np", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 243, 0, "numpy", true, false, "NumPy", 89, null, "Data Scientist,AI,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000244"), "llm,rag,agents", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 244, 0, "langchain", true, false, "LangChain", 86, null, "Generative AI,LLM,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000245"), "llm,prompt engineering,openai,gemini", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 245, 0, "genai", true, false, "Generative AI", 92, null, "Generative AI,AI,LLM", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000246"), "natural language processing,transformers,huggingface", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 246, 0, "nlp", true, false, "NLP", 82, null, "NLP,AI,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000247"), "opencv,yolo,image processing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 247, 0, "cv", true, false, "Computer Vision", 79, null, "Computer Vision,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000248"), "neural networks,tf.keras", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 248, 0, "keras", true, false, "Keras", 81, null, "AI,Machine Learning,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000249"), "transformers,hf hub,datasets", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 249, 0, "huggingface", true, false, "Hugging Face", 83, null, "AI,NLP,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000250"), "bert,gpt,attention", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 250, 0, "huggingface", true, false, "Transformers", 80, null, "AI,NLP,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000251"), "llms,foundation models", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 251, 0, "llm", true, false, "Large Language Models (LLMs)", 86, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000252"), "few shot,chain of thought", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 252, 0, "prompt", true, false, "Prompt Engineering", 84, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000253"), "rag,semantic search", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 253, 0, "rag", true, false, "RAG (Retrieval-Augmented Generation)", 82, null, "AI,Generative AI,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000254"), "rag framework", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 254, 0, "llamaindex", true, false, "LlamaIndex", 74, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000255"), "ai agents,agentic workflows", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 255, 0, "langchain", true, false, "LangGraph", 75, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000256"), "gpt-4,embeddings,assistants", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 256, 0, "openai", true, false, "OpenAI API", 84, null, "AI,Full-Stack,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000257"), "google ai studio,vertex ai", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 257, 0, "gemini", true, false, "Gemini API", 79, null, "AI,Full-Stack,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000258"), "claude,tool use", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 258, 0, "anthropic", true, false, "Anthropic Claude API", 76, null, "AI,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000259"), "image processing,cv2", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 259, 0, "opencv", true, false, "OpenCV", 80, null, "AI,Computer Vision", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000260"), "object detection,ultralytics", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 260, 0, "yolo", true, false, "YOLO", 74, null, "AI,Computer Vision", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000261"), "pyplot,visualization", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 261, 0, "matplotlib", true, false, "Matplotlib", 82, null, "Data Science,AI,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000262"), "statistical plots", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 262, 0, "seaborn", true, false, "Seaborn", 78, null, "Data Science,AI,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000263"), "interactive charts,dash", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 263, 0, "plotly", true, false, "Plotly", 74, null, "Data Science,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000264"), "scientific python,statistics", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 264, 0, "scipy", true, false, "SciPy", 76, null, "Data Science,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000265"), "time series,regression", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 265, 0, "python", true, false, "Statsmodels", 69, null, "Data Science,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000266"), "gradient boosting,tabular ml", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 266, 0, "xgboost", true, false, "XGBoost", 77, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000267"), "gbm,tabular ml", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 267, 0, "lightgbm", true, false, "LightGBM", 73, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000268"), "gradient boosting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 268, 0, "catboost", true, false, "CatBoost", 68, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000269"), "feature selection,scaling", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 269, 0, "ml", true, false, "Feature Engineering", 79, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000270"), "hypothesis testing,bayes,a/b testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 270, 0, "stats", true, false, "Statistics & Probability", 85, null, "Data Science,Data Analyst,AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000271"), "experimentation,significance", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 271, 0, "abtesting", true, false, "A/B Testing", 75, null, "Data Science,Data Analyst,Product", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000272"), "arima,prophet,lstm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 272, 0, "timeseries", true, false, "Time Series Forecasting", 72, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000273"), "q-learning,ppo,gymnasium", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 273, 0, "rl", true, false, "Reinforcement Learning", 69, null, "AI,Research", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000274"), "lora,qlora,peft", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 274, 0, "finetuning", true, false, "Fine-Tuning LLMs", 76, null, "AI,Generative AI,MLOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000275"), "embeddings search,hnsw", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 275, 0, "vectordb", true, false, "Vector Databases", 78, null, "AI,Generative AI,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000276"), "vector store", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 276, 0, "pinecone", true, false, "Pinecone", 73, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000277"), "chroma vector db", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 277, 0, "chromadb", true, false, "ChromaDB", 72, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000278"), "vector search", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 278, 0, "qdrant", true, false, "Qdrant", 70, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000279"), "facebook ai similarity search", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 279, 0, "faiss", true, false, "FAISS", 71, null, "AI,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000280"), "postgres vector", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 280, 0, "postgresql", true, false, "pgvector", 72, null, "AI,Databases,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000281"), "experiment tracking,model registry", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 281, 0, "mlflow", true, false, "MLflow", 74, null, "MLOps,AI,Data Science", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000282"), "experiment tracking", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 282, 0, "wandb", true, false, "Weights & Biases", 71, null, "AI,MLOps,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000283"), "model deployment,monitoring,pipelines", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 283, 0, "mlops", true, false, "MLOps", 77, null, "MLOps,AI,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000284"), "model inference,onnx runtime", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 284, 0, "onnx", true, false, "ONNX", 67, null, "AI,MLOps,Systems", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000285"), "llm serving,inference", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 285, 0, "vllm", true, false, "vLLM", 68, null, "AI,MLOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000286"), "local llm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 286, 0, "ollama", true, false, "Ollama", 75, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000287"), "jupyterlab,colab", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 287, 0, "jupyter", true, false, "Jupyter Notebook", 86, null, "Data Science,AI,Python", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000288"), "nlp pipeline,ner", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 288, 0, "spacy", true, false, "spaCy", 72, null, "AI,NLP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000289"), "text processing,nlp", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 289, 0, "nltk", true, false, "NLTK", 71, null, "AI,NLP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000290"), "diffusion models,image gen", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 290, 0, "stablediffusion", true, false, "Stable Diffusion", 68, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000291"), "asr,tts,audio ai", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 291, 0, "whisper", true, false, "Speech Recognition / Whisper", 68, null, "AI,Generative AI", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000292"), "collaborative filtering,ranking", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 292, 0, "recsys", true, false, "Recommendation Systems", 73, null, "Data Science,Machine Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000293"), "gpu programming,nvidia", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 293, 0, "cuda", true, false, "CUDA", 71, null, "AI,Systems,Deep Learning", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000294"), "github,gitlab,version control", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 294, 0, "git", true, false, "Git", 98, null, "SDE,Frontend,Backend,Full-Stack,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000295"), "git,actions,ci", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 295, 0, "github", true, false, "GitHub", 95, null, "SDE,Frontend,Backend,Full-Stack,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000296"), "vs,ide,.net", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 296, 0, "visualstudio", true, false, "Visual Studio", 83, null, "Backend,.NET,C++,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000297"), "visual studio code,ide", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 297, 0, "vscode", true, false, "VS Code", 94, null, "SDE,Frontend,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000298"), "containers,dockerfile", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 298, 0, "docker", true, false, "Docker", 95, null, "DevOps,Cloud,Backend,SRE,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000299"), "amazon web services,ec2,s3,lambda", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 299, 0, "aws", true, false, "AWS", 96, null, "Cloud,DevOps,Backend,SRE,Architect", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000300"), "microsoft azure", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 300, 0, "azure", true, false, "Azure", 89, null, "Cloud,DevOps,.NET,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000301"), "google cloud", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 301, 0, "gcp", true, false, "GCP", 85, null, "Cloud,DevOps,AI,Data Engineer", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000302"), "k8s,helm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 302, 0, "kubernetes", true, false, "Kubernetes", 91, null, "DevOps,Cloud,SRE,Kubernetes", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000303"), "iac,hcl", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 303, 0, "terraform", true, false, "Terraform", 84, null, "DevOps,Cloud,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000304"), "ubuntu,unix", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 304, 0, "linux", true, false, "Linux", 92, null, "DevOps,SRE,Backend,Cyber Security,Embedded", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000305"), "github actions,jenkins,azure devops", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 305, 0, "cicd", true, false, "CI/CD", 90, null, "DevOps,SRE,Full-Stack,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000306"), "firestore,fcm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 306, 0, "firebase", true, false, "Firebase", 83, null, "Mobile,Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000307"), "reverse proxy", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 307, 0, "nginx", true, false, "Nginx", 80, null, "DevOps,Backend,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000308"), "e2e testing,automation", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 308, 0, "playwright", true, false, "Playwright", 81, null, "SDET,QA,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000309"), "webdriver,qa automation", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 309, 0, "selenium", true, false, "Selenium", 79, null, "SDET,QA", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000310"), "api testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 310, 0, "postman", true, false, "Postman", 86, null, "Backend,QA,SDET,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000311"), "gitlab repos", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 311, 0, "gitlab", true, false, "GitLab", 78, null, "DevOps,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000312"), "atlassian git", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 312, 0, "bitbucket", true, false, "Bitbucket", 72, null, "Backend,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000313"), "workflows,ci cd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 313, 0, "githubactions", true, false, "GitHub Actions", 84, null, "DevOps,Cloud,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000314"), "gitlab runner", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 314, 0, "gitlab", true, false, "GitLab CI/CD", 74, null, "DevOps,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000315"), "jenkins pipeline,ci", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 315, 0, "jenkins", true, false, "Jenkins", 80, null, "DevOps,SRE,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000316"), "gitops,kubernetes cd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 316, 0, "argocd", true, false, "Argo CD", 71, null, "DevOps,Cloud,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000317"), "helm charts,k8s", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 317, 0, "helm", true, false, "Helm", 73, null, "DevOps,Cloud,Kubernetes", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000318"), "configuration management,playbooks", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 318, 0, "ansible", true, false, "Ansible", 75, null, "DevOps,SRE,Linux", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000319"), "infrastructure as code", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 319, 0, "pulumi", true, false, "Pulumi", 65, null, "DevOps,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000320"), "multi container", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 320, 0, "docker", true, false, "Docker Compose", 83, null, "DevOps,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000321"), "containers", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 321, 0, "podman", true, false, "Podman", 63, null, "DevOps,Linux", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000322"), "compute,ec2", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 322, 0, "aws", true, false, "AWS EC2", 81, null, "Cloud,DevOps,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000323"), "serverless aws", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 323, 0, "aws", true, false, "AWS Lambda", 80, null, "Cloud,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000324"), "containers aws", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 324, 0, "aws", true, false, "AWS ECS / EKS", 74, null, "Cloud,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000325"), "managed database aws", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 325, 0, "aws", true, false, "AWS RDS", 75, null, "Cloud,Backend,Databases", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000326"), "cloud security,iam", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 326, 0, "aws", true, false, "AWS IAM", 76, null, "Cloud,Security,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000327"), "azure pipelines,boards", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 327, 0, "azure", true, false, "Azure DevOps", 75, null, "DevOps,Enterprise,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000328"), "serverless azure", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 328, 0, "azure", true, false, "Azure Functions", 70, null, "Cloud,Backend,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000329"), "cdn,workers,dns,waf", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 329, 0, "cloudflare", true, false, "Cloudflare", 77, null, "Cloud,Frontend,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000330"), "nextjs deploy,hosting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 330, 0, "vercel", true, false, "Vercel", 83, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000331"), "static hosting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 331, 0, "netlify", true, false, "Netlify", 76, null, "Frontend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000332"), "paas hosting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 332, 0, "render", true, false, "Render / Railway", 72, null, "Full-Stack,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000333"), "paas", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 333, 0, "heroku", true, false, "Heroku", 71, null, "Full-Stack,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000334"), "httpd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 334, 0, "apache", true, false, "Apache HTTP Server", 70, null, "Backend,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000335"), "reverse proxy,https", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 335, 0, "caddy", true, false, "Caddy", 65, null, "DevOps,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000336"), "load balancer", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 336, 0, "haproxy", true, false, "HAProxy", 66, null, "DevOps,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000337"), "metrics,monitoring", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 337, 0, "prometheus", true, false, "Prometheus", 76, null, "DevOps,SRE,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000338"), "dashboards,observability", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 338, 0, "grafana", true, false, "Grafana", 77, null, "DevOps,SRE,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000339"), "apm,observability", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 339, 0, "datadog", true, false, "Datadog", 71, null, "DevOps,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000340"), "error tracking", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 340, 0, "sentry", true, false, "Sentry", 74, null, "Frontend,Backend,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000341"), "otel,tracing,metrics", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 341, 0, "opentelemetry", true, false, "OpenTelemetry", 70, null, "DevOps,Backend,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000342"), "logstash,kibana,logging", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 342, 0, "elasticsearch", true, false, "ELK Stack", 73, null, "DevOps,SRE,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000343"), "hashicorp vault,secrets management", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 343, 0, "vault", true, false, "Vault", 69, null, "DevOps,Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000344"), "apt,systemd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 344, 0, "ubuntu", true, false, "Ubuntu / Debian", 79, null, "DevOps,Linux,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000345"), "automation scripts", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 345, 0, "bash", true, false, "Shell Scripting", 80, null, "DevOps,Linux,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000346"), "jetbrains,java ide", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 346, 0, "intellij", true, false, "IntelliJ IDEA", 80, null, "Backend,Java", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000347"), "jetbrains,python ide", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 347, 0, "pycharm", true, false, "PyCharm", 76, null, "Backend,Python,Data Science", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000348"), "ai code editor", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 348, 0, "cursor", true, false, "Cursor", 75, null, "Full-Stack,AI,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000349"), "ui design,wireframing,prototyping", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 349, 0, "figma", true, false, "Figma", 82, null, "Frontend,UI,Product", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000350"), "atlassian,issue tracking", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 350, 0, "jira", true, false, "Jira", 78, null, "Agile,SDET,Full-Stack,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000351"), "documentation", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 351, 0, "confluence", true, false, "Confluence", 71, null, "Enterprise,Product", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000352"), "docs,knowledge base", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 352, 0, "notion", true, false, "Notion", 76, null, "Product,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000353"), "rest client", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 353, 0, "insomnia", true, false, "Insomnia", 69, null, "Backend,API", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000354"), "load testing,performance testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 354, 0, "jmeter", true, false, "JMeter", 71, null, "SDET,QA,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000355"), "load testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 355, 0, "k6", true, false, "k6", 69, null, "SDET,DevOps,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000356"), "mobile testing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 356, 0, "appium", true, false, "Appium", 69, null, "SDET,QA,Mobile", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000357"), "static analysis,code quality", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 357, 0, "sonarqube", true, false, "SonarQube", 70, null, "DevOps,Backend,Java", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000358"), "packet analysis,network security", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 358, 0, "wireshark", true, false, "Nmap / Wireshark", 72, null, "Cyber Security,Networks", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000359"), "web security,pentesting", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 359, 0, "burpsuite", true, false, "Burp Suite", 72, null, "Cyber Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000360"), "data structures,algorithms,cp", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 360, 0, "dsa", true, false, "DSA", 98, null, "SDE,Backend,Full-Stack,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000361"), "hld,lld,scalability,distributed systems", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 361, 0, "system-design", true, false, "System Design", 95, null, "SDE,Backend,Architect,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000362"), "object oriented programming,solid,design patterns", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 362, 0, "oop", true, false, "OOP", 94, null, "SDE,Backend,Java,.NET,C++", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000363"), "operating systems,concurrency,threads", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 363, 0, "os", true, false, "OS", 90, null, "SDE,Systems,Embedded,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000364"), "computer networks,tcp,http,dns", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 364, 0, "cn", true, false, "CN", 89, null, "SDE,Backend,Cloud,Cyber Security,SRE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000365"), "database management,acid,normalization", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 365, 0, "dbms", true, false, "DBMS", 91, null, "SDE,Backend,Data", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000366"), "owasp,appsec,jwt,oauth", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 366, 0, "security", true, false, "Cyber Security", 84, null, "Cyber Security,AppSec,SOC,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000367"), "gang of four,clean architecture", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 367, 0, "patterns", true, false, "Design Patterns", 85, null, "SDE,Backend,Architect", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000368"), "mvc,model view controller", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 368, 0, "patterns", true, false, "MVC Architecture", 82, null, "Backend,Full-Stack,.NET,PHP", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000369"), "dp,memoization,tabulation", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 369, 0, "dsa", true, false, "Dynamic Programming", 86, null, "SDE,Competitive,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000370"), "bfs,dfs,dijkstra,trees", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 370, 0, "dsa", true, false, "Graph Algorithms", 84, null, "SDE,Competitive,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000371"), "bst,segment tree,binary tree", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 371, 0, "dsa", true, false, "Trees & Tries", 82, null, "SDE,Competitive", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000372"), "recursion,divide and conquer", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 372, 0, "dsa", true, false, "Recursion & Backtracking", 82, null, "SDE,Competitive", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000373"), "threads,mutex,async,deadlock", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 373, 0, "concurrency", true, false, "Concurrency & Multithreading", 81, null, "Backend,Systems,SDE", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000374"), "cap theorem,consensus,raft,sharding", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 374, 0, "distributed", true, false, "Distributed Systems", 82, null, "Backend,Cloud,SRE,System Design", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000375"), "architecture,scalability,load balancing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 375, 0, "systemdesign", true, false, "High-Level Design (HLD)", 83, null, "Backend,SDE,System Design", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000376"), "lld,solid,class diagrams,machine coding", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 376, 0, "systemdesign", true, false, "Low-Level Design (LLD)", 84, null, "Backend,SDE,System Design", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000377"), "clean code,oop principles", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 377, 0, "designpatterns", true, false, "SOLID Principles", 83, null, "Backend,SDE,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000378"), "onion architecture,hexagonal,ddd", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 378, 0, "architecture", true, false, "Clean Architecture", 78, null, "Backend,SDE,.NET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000379"), "aggregates,bounded contexts", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 379, 0, "architecture", true, false, "Domain-Driven Design (DDD)", 73, null, "Backend,Enterprise", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000380"), "pub sub,cqrs,event sourcing", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 380, 0, "architecture", true, false, "Event-Driven Architecture", 78, null, "Backend,Microservices,Cloud", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000381"), "cpu,pipelining,cache memory", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 381, 0, "cpu", true, false, "Computer Architecture", 75, null, "Systems,Embedded,Core CS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000382"), "lexer,parser,ast,llvm", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 382, 0, "compiler", true, false, "Compiler Design", 69, null, "Systems,Core CS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000383"), "automata,turing machines,regex", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 383, 0, "toc", true, false, "Theory of Computation", 70, null, "Core CS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000384"), "combinatorics,graph theory,logic", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 384, 0, "math", true, false, "Discrete Mathematics", 76, null, "Core CS,AI,Competitive", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000385"), "matrices,eigenvalues,vectors", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 385, 0, "math", true, false, "Linear Algebra", 80, null, "AI,Machine Learning,Data Science,Graphics", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000386"), "gradient descent,derivatives", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 386, 0, "math", true, false, "Calculus & Optimization", 76, null, "AI,Machine Learning,Data Science", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000387"), "rsa,aes,tls,hashing,pki", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 387, 0, "crypto", true, false, "Cryptography", 75, null, "Cyber Security,Blockchain,Backend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000388"), "xss,csrf,sql injection,appsec", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 388, 0, "owasp", true, false, "OWASP Top 10", 78, null, "Cyber Security,Backend,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000389"), "ethical hacking,vulnerability assessment", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 389, 0, "pentest", true, false, "Penetration Testing", 73, null, "Cyber Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000390"), "firewalls,vpn,ids,tls", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 390, 0, "security", true, false, "Network Security", 74, null, "Cyber Security,Cloud,Networks", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000391"), "dns,http2,http3,tls handshake", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 391, 0, "network", true, false, "TCP/IP & HTTP/HTTPS", 80, null, "Backend,Networks,DevOps", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000392"), "sdlc,requirements,architecture", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 392, 0, "se", true, false, "Software Engineering", 79, null, "SDE,Full-Stack", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000393"), "sprint,kanban,retrospective", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 393, 0, "agile", true, false, "Agile & Scrum", 81, null, "Full-Stack,SDET,Product", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000394"), "tdd,mocking,assertions", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 394, 0, "testing", true, false, "Unit Testing", 83, null, "Backend,Frontend,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000395"), "contract testing,e2e", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 395, 0, "testing", true, false, "Integration & API Testing", 79, null, "Backend,SDET,QA", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000396"), "red green refactor", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 396, 0, "tdd", true, false, "Test-Driven Development (TDD)", 74, null, "Backend,SDE,SDET", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000397"), "stack,heap,garbage collection,pointers", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 397, 0, "systems", true, false, "Memory Management", 77, null, "Systems,C++,Java,Core CS", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000398"), "analytical thinking,algorithms", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 398, 0, "dsa", true, false, "Problem Solving", 88, null, "SDE,Competitive,Data Analyst", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000399"), "flamegraphs,tracing,root cause", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 399, 0, "debug", true, false, "Debugging & Profiling", 80, null, "SDE,Backend,Frontend", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000400"), "consensus,merkle tree,defi", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 400, 0, "blockchain", true, false, "Blockchain Fundamentals", 68, null, "Blockchain,Web3", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000401"), "rbac,abac,session management", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 401, 0, "security", true, false, "Software Security & Auth", 77, null, "Backend,Full-Stack,Security", 0, 1, null, null, null },
                    { new Guid("c0000000-0000-0000-0000-000000000402"), "bnf,ast", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 402, 0, "parsing", true, false, "Regular Languages & Parsing", 63, null, "Core CS,Systems", 0, 1, null, null, null }
                });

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
                name: "IX_tbl_skill_catalog_approved_by_user_id",
                table: "tbl_skill_catalog",
                column: "approved_by_user_id");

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
                name: "IX_tbl_skill_catalog_status_popularity_score",
                table: "tbl_skill_catalog",
                columns: new[] { "status", "popularity_score" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_catalog_submitted_by_user_id",
                table: "tbl_skill_catalog",
                column: "submitted_by_user_id");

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
                name: "IX_tbl_skill_passport_proficiencies_skill_passport_id_display_~",
                table: "tbl_skill_passport_proficiencies",
                columns: new[] { "skill_passport_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_proficiencies_updated_by",
                table: "tbl_skill_passport_proficiencies",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_skills_created_by",
                table: "tbl_skill_passport_skills",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_skill_passport_skills_skill_passport_id_display_order",
                table: "tbl_skill_passport_skills",
                columns: new[] { "skill_passport_id", "display_order" });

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

            migrationBuilder.Sql(@"
                CREATE UNIQUE INDEX ix_tbl_skill_catalog_name_lower
                ON tbl_skill_catalog (lower(name))
                WHERE is_deleted = false;
            ");

            migrationBuilder.Sql(@"
                CREATE UNIQUE INDEX ix_tbl_skill_passport_skills_passport_cat_name_lower
                ON tbl_skill_passport_skills (skill_passport_id, category, lower(skill_name))
                WHERE is_deleted = false;
            ");

            migrationBuilder.Sql(@"
                CREATE UNIQUE INDEX ix_tbl_skill_passport_proficiencies_passport_domain_lower
                ON tbl_skill_passport_proficiencies (skill_passport_id, lower(domain_name))
                WHERE is_deleted = false;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_tbl_skill_catalog_name_lower;");
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_tbl_skill_passport_skills_passport_cat_name_lower;");
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_tbl_skill_passport_proficiencies_passport_domain_lower;");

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
