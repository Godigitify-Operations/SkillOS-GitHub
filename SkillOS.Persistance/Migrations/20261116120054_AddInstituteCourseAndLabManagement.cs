using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteCourseAndLabManagement : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tbl_course_projects' AND column_name='thumbnail_blob') THEN
                        ALTER TABLE tbl_course_projects RENAME COLUMN thumbnail_blob TO thumbnail_url;
                    END IF;
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tbl_course_projects' AND column_name='icon_blob') THEN
                        ALTER TABLE tbl_course_projects RENAME COLUMN icon_blob TO icon_url;
                    END IF;
                END $$;

                DROP TABLE IF EXISTS tbl_lab_test_cases CASCADE;
                DROP TABLE IF EXISTS tbl_lab_starter_files CASCADE;
                DROP TABLE IF EXISTS tbl_lab_attachments CASCADE;
                DROP TABLE IF EXISTS tbl_course_labs CASCADE;
                DROP TABLE IF EXISTS tbl_course_resources CASCADE;
                DROP TABLE IF EXISTS tbl_course_assignments CASCADE;

                DELETE FROM tbl_role_permissions WHERE id IN (18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28);
                DELETE FROM tbl_user_roles WHERE id = 1000;
                DELETE FROM tbl_users WHERE id = 'c2e5b3f1-7e2b-4d8c-8d4e-6b9e3f1c85d2';
                DELETE FROM tbl_roles WHERE id = '7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50';
                DELETE FROM tbl_menus WHERE id BETWEEN 401 AND 407;
                DELETE FROM tbl_modules WHERE id = 4;
            ");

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
                table: "tbl_modules",
                columns: new[] { "id", "created_at", "description", "is_deleted", "name", "updated_at" },
                values: new object[] { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "University and Institute Administration for courses, labs, students, and grading", false, "Institute Admin", null });

            migrationBuilder.InsertData(
                table: "tbl_roles",
                columns: new[] { "id", "created_at", "created_by", "description", "is_active", "is_deleted", "name", "updated_at", "updated_by" },
                values: new object[] { new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "University & Institute Administrator for courses, labs, students, and grading", true, false, "InstituteAdmin", null, null });

            migrationBuilder.InsertData(
                table: "tbl_users",
                columns: new[] { "id", "created_at", "created_by", "email", "is_active", "is_deleted", "language_code", "password_hash", "password_salt", "phone", "refresh_token", "refresh_token_expires_at", "tokens_revoked_before", "updated_at", "updated_by", "user_name" },
                values: new object[] { new Guid("c2e5b3f1-7e2b-4d8c-8d4e-6b9e3f1c85d2"), new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, "institute.admin@techlearns.com", true, false, "en", "dEPWesZTxWykanVwFZPscL9r8h/XN9dbYMxq7xjDuK0=", "skillos+admin+seed+salt+2026+fixed==", null, null, null, null, null, null, "institute.admin@techlearns.com" });

            migrationBuilder.InsertData(
                table: "tbl_menus",
                columns: new[] { "id", "created_at", "description", "display_order", "icon", "is_deleted", "module_id", "name", "nav_section", "parent_menu_id", "permissions_supported", "route", "updated_at" },
                values: new object[,]
                {
                    { 401, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Institute admin portal dashboard", 1, "LayoutDashboard", false, 4, "Dashboard", 1, null, new[] { 1 }, "/institute-admin", null },
                    { 402, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage college courses and interactive labs", 2, "BookOpen", false, 4, "Courses", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/courses", null },
                    { 403, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manage enrolled students and roll numbers", 3, "Users", false, 4, "Students", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/students", null },
                    { 404, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "View student lab submissions", 4, "FileText", false, 4, "Submissions", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/submissions", null },
                    { 405, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Evaluate and score student submissions", 5, "CheckSquare", false, 4, "Grading", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/grading", null },
                    { 406, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Institute performance and analytics reports", 6, "BarChart3", false, 4, "Reports", 2, null, new[] { 1 }, "/institute-admin/reports", null },
                    { 407, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Configure grading rules and college profile", 7, "Settings", false, 4, "Institute Settings", 2, null, new[] { 1, 2, 3, 4 }, "/institute-admin/settings", null }
                });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 25, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 301, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 26, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 302, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 27, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 303, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 28, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 304, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null }
                });

            migrationBuilder.InsertData(
                table: "tbl_user_roles",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "role_id", "updated_at", "updated_by", "user_id" },
                values: new object[] { 1000, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null, new Guid("c2e5b3f1-7e2b-4d8c-8d4e-6b9e3f1c85d2") });

            migrationBuilder.InsertData(
                table: "tbl_role_permissions",
                columns: new[] { "id", "created_at", "created_by", "is_active", "is_deleted", "menu_id", "permissions", "role_id", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 18, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 401, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 19, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 402, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 20, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 403, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 21, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 404, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 22, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 405, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 23, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 406, new[] { 1 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null },
                    { 24, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, false, 407, new[] { 1, 2, 3, 4 }, new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"), null, null }
                });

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
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_lesson_id_order_index",
                table: "tbl_course_labs",
                columns: new[] { "lesson_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_labs_updated_by",
                table: "tbl_course_labs",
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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_course_assignments");

            migrationBuilder.DropTable(
                name: "tbl_course_resources");

            migrationBuilder.DropTable(
                name: "tbl_lab_attachments");

            migrationBuilder.DropTable(
                name: "tbl_lab_starter_files");

            migrationBuilder.DropTable(
                name: "tbl_lab_test_cases");

            migrationBuilder.DropTable(
                name: "tbl_course_labs");

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 18);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 19);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 20);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 21);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 22);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 23);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 24);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 25);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 26);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 27);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 28);

            migrationBuilder.DeleteData(
                table: "tbl_user_roles",
                keyColumn: "id",
                keyValue: 1000);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 401);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 402);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 403);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 404);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 405);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 406);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 407);

            migrationBuilder.DeleteData(
                table: "tbl_roles",
                keyColumn: "id",
                keyValue: new Guid("7f4a2b91-1e3d-4c8a-9f05-2b6d8c4e1a50"));

            migrationBuilder.DeleteData(
                table: "tbl_users",
                keyColumn: "id",
                keyValue: new Guid("c2e5b3f1-7e2b-4d8c-8d4e-6b9e3f1c85d2"));

            migrationBuilder.DeleteData(
                table: "tbl_modules",
                keyColumn: "id",
                keyValue: 4);

            migrationBuilder.Sql(@"
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tbl_course_projects' AND column_name='thumbnail_url') THEN
                        ALTER TABLE tbl_course_projects RENAME COLUMN thumbnail_url TO thumbnail_blob;
                    END IF;
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tbl_course_projects' AND column_name='icon_url') THEN
                        ALTER TABLE tbl_course_projects RENAME COLUMN icon_url TO icon_blob;
                    END IF;
                END $$;");
        }
    }
}
