using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;
using SkillOS.Domain.Audit;
using SkillOS.Domain.Notification;
using SkillOS.Domain.User;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_modules",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_modules", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "tbl_users",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    user_name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    password_hash = table.Column<string>(type: "text", nullable: false),
                    password_salt = table.Column<string>(type: "text", nullable: false),
                    phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    refresh_token = table.Column<string>(type: "text", nullable: true),
                    refresh_token_expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    tokens_revoked_before = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    language_code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_users", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_users_tbl_users_updated_by",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_users_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_menus",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    module_id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    route = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    icon = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    nav_section = table.Column<int>(type: "integer", nullable: false),
                    parent_menu_id = table.Column<int>(type: "integer", nullable: true),
                    permissions_supported = table.Column<int[]>(type: "integer[]", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_menus", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_menus_tbl_menus_parent_menu_id",
                        column: x => x.parent_menu_id,
                        principalTable: "tbl_menus",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_menus_tbl_modules_module_id",
                        column: x => x.module_id,
                        principalTable: "tbl_modules",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "tbl_activity_logs",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    module = table.Column<int>(type: "integer", nullable: false),
                    entity_type = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    entity_id = table.Column<Guid>(type: "uuid", nullable: false),
                    entity_name = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    action = table.Column<int>(type: "integer", nullable: false),
                    Changes = table.Column<List<FieldChange>>(type: "jsonb", nullable: true),
                    ip_address = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_activity_logs", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_activity_logs_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_activity_logs_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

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
                name: "tbl_fields_of_study",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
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
                    table.PrimaryKey("PK_tbl_fields_of_study", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_fields_of_study_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_fields_of_study_tbl_users_updated_by_user_id",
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
                    name = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    short_name = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    code = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    state = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    city = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    aliases = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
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
                name: "tbl_instructors",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    bio = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    avatar_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    is_verified = table.Column<bool>(type: "boolean", nullable: false),
                    experience_years = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    total_courses = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    total_learners = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_instructors", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_instructors_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_instructors_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_notification_logs",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    group_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    channel = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    priority = table.Column<int>(type: "integer", nullable: false),
                    template_key = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    message = table.Column<string>(type: "text", nullable: true),
                    is_read = table.Column<bool>(type: "boolean", nullable: false),
                    read_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    data = table.Column<Dictionary<string, string>>(type: "jsonb", nullable: true),
                    external_message_id = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    error_code = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    error_message = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    delivered_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    correlation_id = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_notification_logs", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_notification_logs_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_notification_logs_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_notification_logs_tbl_users_user_id1",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "tbl_notification_templates",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    template_key = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    category = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    email_subject = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    email_body = table.Column<string>(type: "text", nullable: true),
                    sms_body = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    sms_provider_template_id = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    is_sms_approved = table.Column<bool>(type: "boolean", nullable: false),
                    whats_app_body = table.Column<string>(type: "character varying(4096)", maxLength: 4096, nullable: true),
                    whats_app_provider_template_id = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    is_whats_app_approved = table.Column<bool>(type: "boolean", nullable: false),
                    in_app_title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    in_app_body = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    in_app_icon = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    push_title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    push_body = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Placeholders = table.Column<List<TemplatePlaceholder>>(type: "jsonb", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_notification_templates", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_notification_templates_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_notification_templates_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_roles",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_roles", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_roles_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_roles_tbl_users_updated_by_user_id",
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

            migrationBuilder.CreateTable(
                name: "tbl_universities",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    slug = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    short_description = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    website_url = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    logo_url = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    city = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    region = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    address = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    university_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    ownership_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    founded_year = table.Column<int>(type: "integer", nullable: true),
                    contact_email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    contact_phone = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    status = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    is_published = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_universities", x => x.id);
                    table.CheckConstraint("ck_tbl_universities_slug_lowercase", "slug = lower(slug)");
                    table.ForeignKey(
                        name: "fk_tbl_universities_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_universities_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_user_notification_preferences",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    template_key = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    enable_in_app = table.Column<bool>(type: "boolean", nullable: false),
                    enable_email = table.Column<bool>(type: "boolean", nullable: false),
                    enable_sms = table.Column<bool>(type: "boolean", nullable: false),
                    enable_whats_app = table.Column<bool>(type: "boolean", nullable: false),
                    enable_push = table.Column<bool>(type: "boolean", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_user_notification_preferences", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_user_notification_preferences_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_user_notification_preferences_tbl_users_updated_by_user~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_user_notification_preferences_tbl_users_user_id1",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tbl_verification_codes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    channel = table.Column<int>(type: "integer", nullable: false),
                    purpose = table.Column<int>(type: "integer", nullable: false),
                    destination = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    code_hash = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    code_salt = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    attempt_count = table.Column<int>(type: "integer", nullable: false),
                    verified_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    consumed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_verification_codes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_verification_codes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_verification_codes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_user_permissions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    menu_id = table.Column<int>(type: "integer", nullable: false),
                    OverWritePermissions = table.Column<ICollection<OverWritePermission>>(type: "jsonb", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_user_permissions", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_user_permissions_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_user_permissions_tbl_users_updated_by",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_user_permissions_tbl_users_user_id",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_user_permissions_tbl_menus_menu_id",
                        column: x => x.menu_id,
                        principalTable: "tbl_menus",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tbl_courses_detail",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    subtitle = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    language = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    category = table.Column<int>(type: "integer", nullable: false),
                    difficulty_level = table.Column<int>(type: "integer", nullable: false),
                    badge_text = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    duration_weeks = table.Column<int>(type: "integer", nullable: false),
                    total_hours = table.Column<int>(type: "integer", nullable: false),
                    total_modules = table.Column<int>(type: "integer", nullable: false),
                    base_price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    discounted_price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    discount_expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    thumbnail_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    preview_video_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    preview_video_duration = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    average_rating = table.Column<decimal>(type: "numeric(3,2)", precision: 3, scale: 2, nullable: false),
                    total_ratings = table.Column<int>(type: "integer", nullable: false),
                    total_learners = table.Column<int>(type: "integer", nullable: false),
                    is_published = table.Column<bool>(type: "boolean", nullable: false),
                    related_topics = table.Column<string>(type: "jsonb", nullable: false),
                    instructor_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_courses_detail", x => x.id);
                    table.CheckConstraint("ck_tbl_courses_detail_slug_lowercase", "slug = lower(slug)");
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_instructors_instructor_id",
                        column: x => x.instructor_id,
                        principalTable: "tbl_instructors",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_role_permissions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    role_id = table.Column<Guid>(type: "uuid", nullable: false),
                    menu_id = table.Column<int>(type: "integer", nullable: false),
                    permissions = table.Column<int[]>(type: "integer[]", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_role_permissions", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_role_permissions_tbl_menus_menu_id",
                        column: x => x.menu_id,
                        principalTable: "tbl_menus",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_role_permissions_tbl_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "tbl_roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_role_permissions_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_role_permissions_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_user_roles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_user_roles", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_user_roles_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_user_roles_tbl_users_updated_by",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_user_roles_tbl_users_user_id",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_user_roles_tbl_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "tbl_roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "tbl_learners",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    first_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    last_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    full_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    location = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    terms_accepted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    terms_version = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    education_stage = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    custom_education_stage = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    course_id = table.Column<Guid>(type: "uuid", nullable: true),
                    custom_course = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    institution_id = table.Column<Guid>(type: "uuid", nullable: true),
                    custom_institution = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    target_role_id = table.Column<Guid>(type: "uuid", nullable: true),
                    custom_role = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    learning_language = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    skills = table.Column<string>(type: "jsonb", nullable: true),
                    assessment_status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    onboarding_completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_learners", x => x.id);
                    table.ForeignKey(
                        name: "FK_tbl_learners_tbl_users_created_by",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_learners_tbl_users_updated_by",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tbl_learners_tbl_users_user_id",
                        column: x => x.user_id,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_learners_tbl_courses_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learners_tbl_institutions_institution_id",
                        column: x => x.institution_id,
                        principalTable: "tbl_institutions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_learners_tbl_tech_roles_target_role_id",
                        column: x => x.target_role_id,
                        principalTable: "tbl_tech_roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programmes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    slug = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    education_level = table.Column<int>(type: "integer", nullable: false),
                    field_of_study_id = table.Column<int>(type: "integer", nullable: true),
                    duration_years = table.Column<decimal>(type: "numeric(3,1)", precision: 3, scale: 1, nullable: true),
                    program_mode = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    tuition_fee = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: true),
                    eligibility_criteria = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    degree_awarded = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    status = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)2),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_programmes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_fields_of_study_field_of_study_id",
                        column: x => x.field_of_study_id,
                        principalTable: "tbl_fields_of_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_university_fields_of_study",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    field_of_study_id = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_university_fields_of_study", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_fields_of_study_field_of~",
                        column: x => x.field_of_study_id,
                        principalTable: "tbl_fields_of_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_universities_university_~",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_career_outcomes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role_title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    average_salary = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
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
                    table.PrimaryKey("PK_tbl_course_career_outcomes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_curriculum_modules",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    lesson_count_summary = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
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
                    table.PrimaryKey("PK_tbl_course_curriculum_modules", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_highlights",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    icon_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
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
                    table.PrimaryKey("PK_tbl_course_highlights", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_projects",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    thumbnail_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    icon_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    tools_used = table.Column<string>(type: "jsonb", nullable: false),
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
                    table.PrimaryKey("PK_tbl_course_projects", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_reviews",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    author_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    author_subtitle = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    author_avatar_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    rating = table.Column<int>(type: "integer", nullable: false),
                    comment = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_reviews", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programme_courses",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    programme_id = table.Column<int>(type: "integer", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: true),
                    semester = table.Column<int>(type: "integer", nullable: false),
                    course_code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    course_classification = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    credits = table.Column<decimal>(type: "numeric(4,1)", precision: 4, scale: 1, nullable: true),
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
                    table.PrimaryKey("PK_tbl_programme_courses", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programme_intakes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    programme_id = table.Column<int>(type: "integer", nullable: false),
                    intake_month = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)9),
                    academic_year = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    application_start_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    application_end_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    total_seats = table.Column<int>(type: "integer", nullable: true),
                    available_seats = table.Column<int>(type: "integer", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_programme_intakes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_curriculum_lessons",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    module_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    lesson_type = table.Column<int>(type: "integer", nullable: false),
                    duration_formatted = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    video_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    is_free_preview = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.PrimaryKey("PK_tbl_course_curriculum_lessons", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_course_curriculum_modules~",
                        column: x => x.module_id,
                        principalTable: "tbl_course_curriculum_modules",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_assignments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    total_points = table.Column<int>(type: "integer", nullable: false),
                    due_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    visibility = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)2),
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
                    table.PrimaryKey("PK_tbl_course_assignments", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_assignments_tbl_course_curriculum_lessons_lesson~",
                        column: x => x.lesson_id,
                        principalTable: "tbl_course_curriculum_lessons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_assignments_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_assignments_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_labs",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lab_code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    short_description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    category = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    lab_content = table.Column<string>(type: "text", nullable: false),
                    submission_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    runtime_language = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    total_points = table.Column<int>(type: "integer", nullable: false, defaultValue: 100),
                    pass_points = table.Column<int>(type: "integer", nullable: false, defaultValue: 70),
                    max_attempts = table.Column<int>(type: "integer", nullable: true),
                    time_limit_minutes = table.Column<int>(type: "integer", nullable: true),
                    visibility = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)2),
                    available_from = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    available_until = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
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
                    table.PrimaryKey("PK_tbl_course_labs", x => x.id);
                    table.CheckConstraint("ck_course_labs_schedule", "available_until IS NULL OR available_from IS NULL OR available_until > available_from");
                    table.ForeignKey(
                        name: "fk_tbl_course_labs_tbl_course_curriculum_lessons_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "tbl_course_curriculum_lessons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_labs_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_labs_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_resources",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    resource_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    resource_url = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    file_size_bytes = table.Column<long>(type: "bigint", nullable: true),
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
                    table.PrimaryKey("PK_tbl_course_resources", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_resources_tbl_course_curriculum_lessons_lesson_id",
                        column: x => x.lesson_id,
                        principalTable: "tbl_course_curriculum_lessons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_resources_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_resources_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_lab_attachments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lab_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    url = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    file_size_bytes = table.Column<long>(type: "bigint", nullable: true),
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
                    table.PrimaryKey("PK_tbl_lab_attachments", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_lab_attachments_tbl_course_labs_lab_id",
                        column: x => x.lab_id,
                        principalTable: "tbl_course_labs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_lab_attachments_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_lab_attachments_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_lab_starter_files",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lab_id = table.Column<Guid>(type: "uuid", nullable: false),
                    file_name = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    content = table.Column<string>(type: "text", nullable: true),
                    is_read_only = table.Column<bool>(type: "boolean", nullable: false),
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
                    table.PrimaryKey("PK_tbl_lab_starter_files", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_lab_starter_files_tbl_course_labs_lab_id",
                        column: x => x.lab_id,
                        principalTable: "tbl_course_labs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_lab_starter_files_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_lab_starter_files_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_lab_test_cases",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    lab_id = table.Column<Guid>(type: "uuid", nullable: false),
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
                    table.PrimaryKey("PK_tbl_lab_test_cases", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_lab_test_cases_tbl_course_labs_lab_id",
                        column: x => x.lab_id,
                        principalTable: "tbl_course_labs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_lab_test_cases_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_lab_test_cases_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_fields_of_study",
                columns: new[] { "id", "created_at", "created_by", "display_order", "is_active", "is_deleted", "name", "slug", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 10, true, false, "Engineering & Technology", "engineering-technology", null, null },
                    { 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 20, true, false, "Computer Science & IT", "computer-science-it", null, null },
                    { 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 30, true, false, "Medicine & Health Sciences", "medicine-health-sciences", null, null },
                    { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 40, true, false, "Business & Management", "business-management", null, null },
                    { 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 50, true, false, "Law & Legal Studies", "law-legal-studies", null, null },
                    { 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 60, true, false, "Natural Sciences", "natural-sciences", null, null },
                    { 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 70, true, false, "Mathematics & Statistics", "mathematics-statistics", null, null },
                    { 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 80, true, false, "Architecture & Urban Planning", "architecture-urban-planning", null, null },
                    { 9, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 90, true, false, "Arts, Design & Creative Studies", "arts-design-creative-studies", null, null },
                    { 10, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 100, true, false, "Education", "education", null, null },
                    { 11, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 110, true, false, "Social Sciences & Humanities", "social-sciences-humanities", null, null },
                    { 12, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 120, true, false, "Psychology & Counselling", "psychology-counselling", null, null },
                    { 13, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 130, true, false, "Agriculture & Veterinary Sciences", "agriculture-veterinary-sciences", null, null },
                    { 14, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 140, true, false, "Environmental & Earth Sciences", "environmental-earth-sciences", null, null },
                    { 15, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 150, true, false, "Languages & Linguistics", "languages-linguistics", null, null },
                    { 16, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 160, true, false, "Communication & Media Studies", "communication-media-studies", null, null },
                    { 17, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 170, true, false, "Hospitality, Tourism & Sports", "hospitality-tourism-sports", null, null },
                    { 18, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 180, true, false, "Religion, Philosophy & Ethics", "religion-philosophy-ethics", null, null },
                    { 19, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 190, true, false, "Social Work & Community Services", "social-work-community-services", null, null },
                    { 20, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 200, true, false, "Vocational", "vocational", null, null }
                });

            migrationBuilder.InsertData(
                table: "tbl_modules",
                columns: new[] { "id", "created_at", "description", "is_deleted", "name", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "User, role and permission management, and the activity audit trail", false, "Administration", null },
                    { 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "The learner portal's home and profile screens", false, "Learner", null },
                    { 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Account, notification and privacy settings", false, "Settings", null },
                    { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "University and Institute Administration for courses, labs, students, and grading", false, "Institute Admin", null }
                });

            migrationBuilder.InsertData(
                table: "tbl_notification_templates",
                columns: new[] { "id", "category", "created_at", "created_by", "description", "email_body", "email_subject", "in_app_body", "in_app_icon", "in_app_title", "is_active", "is_deleted", "is_sms_approved", "is_whats_app_approved", "name", "Placeholders", "push_body", "push_title", "sms_body", "sms_provider_template_id", "template_key", "updated_at", "updated_by", "whats_app_body", "whats_app_provider_template_id" },
                values: new object[] { 1, "Account", new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "The one-time code that proves an email address or phone number at registration.", "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background-color:#f6f3f2;margin:0;padding:32px 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;\">\n  <tr>\n    <td align=\"center\">\n      <table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:480px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;\">\n        <!-- The brand bar. A 4px block of colour is the one flourish that survives every\n             client, needs no image, and is still there when images are blocked. -->\n        <tr>\n          <td style=\"height:4px;line-height:4px;font-size:0;background-color:#0340e9;\">&nbsp;</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:32px 32px 0 32px;\">\n            <!-- Sized in the tag as well as the style: Outlook ignores CSS width on an image,\n                 and an unsized 598px logo would blow the 480px card apart. -->\n            <img src=\"https://stskillosprodcin.blob.core.windows.net/brand/logo.png\" alt=\"SkillOS\" width=\"168\" height=\"71\"\n                 style=\"display:block;width:168px;height:auto;border:0;outline:none;text-decoration:none;\" />\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:20px;font-weight:600;color:#002dab;\">Confirm your email address</td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:8px 32px 0 32px;font-size:14px;line-height:22px;color:#4b5563;\">\n            Enter this code to finish creating your SkillOS account.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;\">\n            <div style=\"display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#0340e9;background-color:#eef2ff;border-radius:12px;padding:16px 12px 16px 24px;\">{{ code }}</div>\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 0 32px;font-size:13px;line-height:20px;color:#6b7280;\">\n            The code expires in {{ expiryMinutes }} minutes. If you did not ask to create an account, you can ignore this email — nothing has been created.\n          </td>\n        </tr>\n        <tr>\n          <td align=\"center\" style=\"padding:24px 32px 32px 32px;border-top:1px solid #f1f1f1;\">\n            <div style=\"padding-top:20px;font-size:12px;line-height:18px;color:#9ca3af;\">\n              SkillOS — Build skills through real work<br />\n              This is an automated message, so there is nobody at this address to reply to.\n            </div>\n          </td>\n        </tr>\n      </table>\n    </td>\n  </tr>\n</table>", "{{ code }} is your SkillOS verification code", null, null, null, true, false, false, false, "Account verification code", null, null, null, "{{ code }} is your SkillOS verification code. It expires in {{ expiryMinutes }} minutes. Do not share it with anyone.", null, "ACCOUNT_VERIFICATION_CODE", null, null, null, null });

            migrationBuilder.InsertData(
                table: "tbl_roles",
                columns: new[] { "id", "created_at", "created_by", "description", "is_active", "is_deleted", "name", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Full access to every administration menu", true, false, "Administrator", null, null },
                    { new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "University & Institute Administrator for courses, labs, students, and grading", true, false, "InstituteAdmin", null, null },
                    { new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "Self-registered learner account", true, false, "Learner", null, null }
                });

            migrationBuilder.InsertData(
                table: "tbl_users",
                columns: new[] { "id", "created_at", "created_by", "email", "is_active", "is_deleted", "language_code", "password_hash", "password_salt", "phone", "refresh_token", "refresh_token_expires_at", "tokens_revoked_before", "updated_at", "updated_by", "user_name" },
                values: new object[] { new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "admin@techlearns.com", true, false, "en", "dEPWesZTxWykanVwFZPscL9r8h/XN9dbYMxq7xjDuK0=", "skillos+admin+seed+salt+2026+fixed==", null, null, null, null, null, null, "admin@techlearns.com" });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[,]
                {
                    { 101, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Create, edit and deactivate user accounts", 2, "Users", false, 1, "Manage Users", 2, null, new[] { 1, 2, 3, 4 }, "/admin/users", null },
                    { 102, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Create and edit roles", 3, "ShieldCheck", false, 1, "Manage Roles", 2, null, new[] { 1, 2, 3, 4 }, "/admin/roles", null },
                    { 103, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Grant menu permissions to a role", 4, "KeyRound", false, 1, "Role Permissions", 2, null, new[] { 1, 2, 3 }, "/admin/role-permissions", null },
                    { 104, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Override role permissions for an individual user", 5, "UserCog", false, 1, "User Permissions", 2, null, new[] { 1, 2, 3 }, "/admin/user-permissions", null },
                    { 105, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Audit trail of entity changes", 6, "ScrollText", false, 1, "Activity Logs", 2, null, new[] { 1 }, "/admin/activity-logs", null },
                    { 106, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "The console's landing screen", 1, "LayoutDashboard", false, 1, "Dashboard", 1, null, new[] { 1 }, "/admin", null },
                    { 107, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Browse learner records", 7, "GraduationCap", false, 1, "Manage Learners", 2, null, new[] { 1 }, "/admin/learners", null },
                    { 201, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "The learner portal's landing screen", 1, "LayoutDashboard", false, 2, "Home", 1, null, new[] { 1 }, "/dashboard", null },
                    { 202, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "The learner's own profile", 2, "User", false, 2, "Profile", 1, null, new[] { 1 }, "/profile", null },
                    { 301, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Account settings", 1, "Settings", false, 3, "Settings", 3, null, new[] { 1 }, null, null },
                    { 401, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Institute admin portal dashboard", 1, "LayoutDashboard", false, 4, "Dashboard", 2, null, new[] { 1 }, "/institute-admin", null },
                    { 402, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage college courses and interactive labs", 2, "BookOpen", false, 4, "Courses", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/courses", null },
                    { 403, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage enrolled students and roll numbers", 3, "Users", false, 4, "Students", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/students", null },
                    { 404, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "View student lab submissions", 4, "FileText", false, 4, "Submissions", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/submissions", null },
                    { 405, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Evaluate and score student submissions", 5, "CheckSquare", false, 4, "Grading", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/grading", null },
                    { 406, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Institute performance and analytics reports", 6, "BarChart3", false, 4, "Reports", 2, null, new[] { 1 }, "/institute-admin/reports", null },
                    { 407, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Configure grading rules and college profile", 7, "Settings", false, 4, "Institute Settings", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/settings", null }
                });

            migrationBuilder.InsertData(
                table: "tbl_user_roles",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "role_id", "updated_at", "updated_by", "user_id" },
                values: new object[] { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null, new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1") });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[,]
                {
                    { 302, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Name, email and password", 2, "UserCog", false, 3, "Account", 3, 301, new[] { 1 }, "/settings/account", null },
                    { 303, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Which channels this account hears from", 3, "BellRing", false, 3, "Notifications", 3, 301, new[] { 1 }, "/settings/notifications", null },
                    { 304, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Privacy and security preferences", 4, "ShieldCheck", false, 3, "Privacy & Security", 3, 301, new[] { 1 }, "/settings/privacy", null }
                });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 101, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 102, new[] { 1, 2, 3, 4 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 103, new[] { 1, 2, 3 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 104, new[] { 1, 2, 3 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 105, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 106, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 107, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 301, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 12, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 201, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 13, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 202, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 14, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 301, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 18, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 401, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 19, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 402, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 20, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 403, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 21, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 404, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 22, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 405, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 23, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 406, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 24, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 407, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 25, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 301, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 9, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 302, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 10, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 303, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 11, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 304, new[] { 1 }, new Guid("3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3"), null, null },
                    { 15, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 302, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 16, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 303, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 17, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 304, new[] { 1 }, new Guid("9d2b6f81-4c35-4a7e-b8f0-1e6a3c95d824"), null, null },
                    { 26, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 302, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 27, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 303, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 28, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 304, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null }
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_activity_logs_created_at",
                table: "tbl_activity_logs",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_activity_logs_created_by",
                table: "tbl_activity_logs",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_activity_logs_entity_id",
                table: "tbl_activity_logs",
                column: "entity_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_activity_logs_module",
                table: "tbl_activity_logs",
                column: "module");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_activity_logs_updated_by",
                table: "tbl_activity_logs",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_assignments_created_by",
                table: "tbl_course_assignments",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_assignments_lesson_id",
                table: "tbl_course_assignments",
                column: "lesson_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_assignments_updated_by",
                table: "tbl_course_assignments",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_course_id_order_index",
                table: "tbl_course_career_outcomes",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_created_by",
                table: "tbl_course_career_outcomes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_updated_by",
                table: "tbl_course_career_outcomes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_created_by",
                table: "tbl_course_curriculum_lessons",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_module_id_order_index",
                table: "tbl_course_curriculum_lessons",
                columns: new[] { "module_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_updated_by",
                table: "tbl_course_curriculum_lessons",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_course_id_order_index",
                table: "tbl_course_curriculum_modules",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_created_by",
                table: "tbl_course_curriculum_modules",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_updated_by",
                table: "tbl_course_curriculum_modules",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_course_id_type_order_index",
                table: "tbl_course_highlights",
                columns: new[] { "course_id", "type", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_created_by",
                table: "tbl_course_highlights",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_updated_by",
                table: "tbl_course_highlights",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_created_by",
                table: "tbl_course_labs",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_lab_code",
                table: "tbl_course_labs",
                column: "lab_code",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_labs_lesson_id",
                table: "tbl_course_labs",
                column: "lesson_id",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_lesson_id_order_index",
                table: "tbl_course_labs",
                columns: new[] { "lesson_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_updated_by",
                table: "tbl_course_labs",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_course_id_order_index",
                table: "tbl_course_projects",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_created_by",
                table: "tbl_course_projects",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_updated_by",
                table: "tbl_course_projects",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_resources_created_by",
                table: "tbl_course_resources",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_resources_lesson_id",
                table: "tbl_course_resources",
                column: "lesson_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_resources_updated_by",
                table: "tbl_course_resources",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_reviews_course_id",
                table: "tbl_course_reviews",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_reviews_created_by",
                table: "tbl_course_reviews",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_reviews_updated_by",
                table: "tbl_course_reviews",
                column: "updated_by");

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
                name: "IX_tbl_courses_detail_category",
                table: "tbl_courses_detail",
                column: "category");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_created_by",
                table: "tbl_courses_detail",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_courses_detail_instructor_id",
                table: "tbl_courses_detail",
                column: "instructor_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_slug",
                table: "tbl_courses_detail",
                column: "slug",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_updated_by",
                table: "tbl_courses_detail",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_created_by",
                table: "tbl_fields_of_study",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_display_order",
                table: "tbl_fields_of_study",
                column: "display_order");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_slug",
                table: "tbl_fields_of_study",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_updated_by",
                table: "tbl_fields_of_study",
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
                name: "IX_tbl_instructors_created_by",
                table: "tbl_instructors",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_instructors_updated_by",
                table: "tbl_instructors",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_attachments_created_by",
                table: "tbl_lab_attachments",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_lab_attachments_lab_id",
                table: "tbl_lab_attachments",
                column: "lab_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_attachments_updated_by",
                table: "tbl_lab_attachments",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_starter_files_created_by",
                table: "tbl_lab_starter_files",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_starter_files_lab_id_file_name",
                table: "tbl_lab_starter_files",
                columns: new[] { "lab_id", "file_name" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_starter_files_updated_by",
                table: "tbl_lab_starter_files",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_test_cases_created_by",
                table: "tbl_lab_test_cases",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_test_cases_lab_id_order_index",
                table: "tbl_lab_test_cases",
                columns: new[] { "lab_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_lab_test_cases_updated_by",
                table: "tbl_lab_test_cases",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_course_id",
                table: "tbl_learners",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learners_created_by",
                table: "tbl_learners",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_institution_id",
                table: "tbl_learners",
                column: "institution_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_learners_target_role_id",
                table: "tbl_learners",
                column: "target_role_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learners_updated_by",
                table: "tbl_learners",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_learners_user_id",
                table: "tbl_learners",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_tbl_menus_module_id",
                table: "tbl_menus",
                column: "module_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_menus_parent_menu_id",
                table: "tbl_menus",
                column: "parent_menu_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_correlation_id",
                table: "tbl_notification_logs",
                column: "correlation_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_created_by",
                table: "tbl_notification_logs",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_group_id",
                table: "tbl_notification_logs",
                column: "group_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_status",
                table: "tbl_notification_logs",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_updated_by",
                table: "tbl_notification_logs",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_user_id_channel_created_at",
                table: "tbl_notification_logs",
                columns: new[] { "user_id", "channel", "created_at" },
                descending: new[] { false, false, true });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_logs_user_id_is_read",
                table: "tbl_notification_logs",
                columns: new[] { "user_id", "is_read" },
                filter: "is_read = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_templates_category",
                table: "tbl_notification_templates",
                column: "category");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_templates_created_by",
                table: "tbl_notification_templates",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_templates_template_key",
                table: "tbl_notification_templates",
                column: "template_key",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_notification_templates_updated_by",
                table: "tbl_notification_templates",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programme_courses_course_id",
                table: "tbl_programme_courses",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_created_by",
                table: "tbl_programme_courses",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses",
                columns: new[] { "programme_id", "semester", "course_code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_updated_by",
                table: "tbl_programme_courses",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_intakes_created_by",
                table: "tbl_programme_intakes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programme_intakes_programme_id",
                table: "tbl_programme_intakes",
                column: "programme_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_intakes_updated_by",
                table: "tbl_programme_intakes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_created_by",
                table: "tbl_programmes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_education_level",
                table: "tbl_programmes",
                column: "education_level");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programmes_field_of_study_id",
                table: "tbl_programmes",
                column: "field_of_study_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_program_mode",
                table: "tbl_programmes",
                column: "program_mode");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_status",
                table: "tbl_programmes",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programmes_university_id",
                table: "tbl_programmes",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_university_id_slug",
                table: "tbl_programmes",
                columns: new[] { "university_id", "slug" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_updated_by",
                table: "tbl_programmes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_role_permissions_created_by",
                table: "tbl_role_permissions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_role_permissions_menu_id",
                table: "tbl_role_permissions",
                column: "menu_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_role_permissions_role_id_menu_id",
                table: "tbl_role_permissions",
                columns: new[] { "role_id", "menu_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_role_permissions_updated_by",
                table: "tbl_role_permissions",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_roles_created_by",
                table: "tbl_roles",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_roles_name",
                table: "tbl_roles",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_roles_updated_by",
                table: "tbl_roles",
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

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_created_by",
                table: "tbl_universities",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_ownership_type",
                table: "tbl_universities",
                column: "ownership_type");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_slug",
                table: "tbl_universities",
                column: "slug",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_status",
                table: "tbl_universities",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_university_type",
                table: "tbl_universities",
                column: "university_type");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_updated_by",
                table: "tbl_universities",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_created_by",
                table: "tbl_university_fields_of_study",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_university_fields_of_study_field_of_study_id",
                table: "tbl_university_fields_of_study",
                column: "field_of_study_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_university_id_field_of_study~",
                table: "tbl_university_fields_of_study",
                columns: new[] { "university_id", "field_of_study_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_updated_by",
                table: "tbl_university_fields_of_study",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_notification_preferences_created_by",
                table: "tbl_user_notification_preferences",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_notification_preferences_updated_by",
                table: "tbl_user_notification_preferences",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_notification_preferences_user_id_template_key",
                table: "tbl_user_notification_preferences",
                columns: new[] { "user_id", "template_key" },
                unique: true,
                filter: "is_deleted = false")
                .Annotation("Npgsql:NullsDistinct", false);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_permissions_created_by",
                table: "tbl_user_permissions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_user_permissions_menu_id",
                table: "tbl_user_permissions",
                column: "menu_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_permissions_updated_by",
                table: "tbl_user_permissions",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_permissions_user_id_menu_id",
                table: "tbl_user_permissions",
                columns: new[] { "user_id", "menu_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_roles_created_by",
                table: "tbl_user_roles",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_user_roles_role_id",
                table: "tbl_user_roles",
                column: "role_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_roles_updated_by",
                table: "tbl_user_roles",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_user_roles_user_id_role_id",
                table: "tbl_user_roles",
                columns: new[] { "user_id", "role_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_created_by",
                table: "tbl_users",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_phone",
                table: "tbl_users",
                column: "phone",
                unique: true,
                filter: "phone IS NOT NULL AND phone <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_refresh_token",
                table: "tbl_users",
                column: "refresh_token",
                unique: true,
                filter: "refresh_token IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_updated_by",
                table: "tbl_users",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_user_name",
                table: "tbl_users",
                column: "user_name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_verification_codes_channel_destination_created_at",
                table: "tbl_verification_codes",
                columns: new[] { "channel", "destination", "created_at" },
                descending: new[] { false, false, true });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_verification_codes_created_by",
                table: "tbl_verification_codes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_verification_codes_expires_at",
                table: "tbl_verification_codes",
                column: "expires_at");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_verification_codes_updated_by",
                table: "tbl_verification_codes",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_activity_logs");

            migrationBuilder.DropTable(
                name: "tbl_course_assignments");

            migrationBuilder.DropTable(
                name: "tbl_course_career_outcomes");

            migrationBuilder.DropTable(
                name: "tbl_course_highlights");

            migrationBuilder.DropTable(
                name: "tbl_course_projects");

            migrationBuilder.DropTable(
                name: "tbl_course_resources");

            migrationBuilder.DropTable(
                name: "tbl_course_reviews");

            migrationBuilder.DropTable(
                name: "tbl_lab_attachments");

            migrationBuilder.DropTable(
                name: "tbl_lab_starter_files");

            migrationBuilder.DropTable(
                name: "tbl_lab_test_cases");

            migrationBuilder.DropTable(
                name: "tbl_learners");

            migrationBuilder.DropTable(
                name: "tbl_notification_logs");

            migrationBuilder.DropTable(
                name: "tbl_notification_templates");

            migrationBuilder.DropTable(
                name: "tbl_programme_courses");

            migrationBuilder.DropTable(
                name: "tbl_programme_intakes");

            migrationBuilder.DropTable(
                name: "tbl_role_permissions");

            migrationBuilder.DropTable(
                name: "tbl_university_fields_of_study");

            migrationBuilder.DropTable(
                name: "tbl_user_notification_preferences");

            migrationBuilder.DropTable(
                name: "tbl_user_permissions");

            migrationBuilder.DropTable(
                name: "tbl_user_roles");

            migrationBuilder.DropTable(
                name: "tbl_verification_codes");

            migrationBuilder.DropTable(
                name: "tbl_course_labs");

            migrationBuilder.DropTable(
                name: "tbl_courses");

            migrationBuilder.DropTable(
                name: "tbl_institutions");

            migrationBuilder.DropTable(
                name: "tbl_tech_roles");

            migrationBuilder.DropTable(
                name: "tbl_programmes");

            migrationBuilder.DropTable(
                name: "tbl_menus");

            migrationBuilder.DropTable(
                name: "tbl_roles");

            migrationBuilder.DropTable(
                name: "tbl_course_curriculum_lessons");

            migrationBuilder.DropTable(
                name: "tbl_fields_of_study");

            migrationBuilder.DropTable(
                name: "tbl_universities");

            migrationBuilder.DropTable(
                name: "tbl_modules");

            migrationBuilder.DropTable(
                name: "tbl_course_curriculum_modules");

            migrationBuilder.DropTable(
                name: "tbl_courses_detail");

            migrationBuilder.DropTable(
                name: "tbl_instructors");

            migrationBuilder.DropTable(
                name: "tbl_users");
        }
    }
}
