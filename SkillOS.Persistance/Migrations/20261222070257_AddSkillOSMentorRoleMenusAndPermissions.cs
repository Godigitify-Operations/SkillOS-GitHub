using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddSkillOSMentorRoleMenusAndPermissions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "cohort_id",
                table: "tbl_mentor_invitations",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.Sql("""
                ALTER TABLE tbl_mentor_invitations ADD COLUMN IF NOT EXISTS course_id uuid;
                ALTER TABLE tbl_mentor_invitations ADD COLUMN IF NOT EXISTS instructor_id uuid;
                """);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 402,
                column: "display_order",
                value: 4);

            migrationBuilder.UpdateData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 403,
                column: "display_order",
                value: 3);

            migrationBuilder.Sql("""
                INSERT INTO tbl_menus (id, created_at, description, display_order, icon, is_deleted, module_id, name, nav_section, parent_menu_id, permissions_supported, route, updated_at)
                VALUES (110, TIMESTAMPTZ '2025-01-01T00:00:00Z', 'Invite and manage SkillOS course mentors', 10, 'UserCheck', FALSE, 1, 'Mentors', 2, NULL, ARRAY[1,2,3,4]::integer[], '/admin/mentors', NULL)
                ON CONFLICT (id) DO UPDATE SET
                    description = EXCLUDED.description,
                    display_order = EXCLUDED.display_order,
                    icon = EXCLUDED.icon,
                    is_deleted = FALSE,
                    module_id = EXCLUDED.module_id,
                    name = EXCLUDED.name,
                    nav_section = EXCLUDED.nav_section,
                    parent_menu_id = EXCLUDED.parent_menu_id,
                    permissions_supported = EXCLUDED.permissions_supported,
                    route = EXCLUDED.route;

                INSERT INTO tbl_roles (id, created_at, created_by, description, is_active, is_deleted, name, updated_at, updated_by)
                SELECT '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70', TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, 'Mentor/instructor assigned to individual SkillOS catalog courses', TRUE, FALSE, 'SkillOSMentor', NULL, NULL
                WHERE NOT EXISTS (
                    SELECT 1 FROM tbl_roles
                    WHERE name = 'SkillOSMentor'
                );
                """);

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 34,
                column: "permissions",
                value: new[] { 1 });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 35,
                column: "permissions",
                value: new[] { 1, 2, 3, 4 });

            migrationBuilder.Sql("""
                SELECT setval(
                    pg_get_serial_sequence('tbl_role_permissions', 'id'),
                    COALESCE((SELECT MAX(id) FROM tbl_role_permissions), 1)
                );

                WITH desired(id, menu_id, permissions, role_id) AS (
                    VALUES
                        (53, 406, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (54, 407, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (55, 408, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (56, 402, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (57, 404, ARRAY[1,2,3,4]::integer[],  '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (58, 301, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (59, 302, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (60, 303, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (61, 304, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (62, 110, ARRAY[1,2,3,4]::integer[],  '3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3'::uuid)
                )
                INSERT INTO tbl_role_permissions (id, created_at, created_by, is_active, is_deleted, menu_id, permissions, role_id, updated_at, updated_by)
                SELECT
                    CASE
                        WHEN EXISTS (SELECT 1 FROM tbl_role_permissions rp_id WHERE rp_id.id = d.id)
                            THEN nextval(pg_get_serial_sequence('tbl_role_permissions', 'id'))
                        ELSE d.id
                    END,
                    TIMESTAMPTZ '2025-01-01T00:00:00Z', NULL, TRUE, FALSE, d.menu_id, d.permissions, d.role_id, NULL, NULL
                FROM desired d
                WHERE NOT EXISTS (
                    SELECT 1 FROM tbl_role_permissions rp
                    WHERE rp.role_id = d.role_id AND rp.menu_id = d.menu_id
                );

                WITH desired(menu_id, permissions, role_id) AS (
                    VALUES
                        (406, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (407, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (408, ARRAY[1]::integer[],        '5a8d1c73-9e42-4b6f-a315-7c2e9f04b618'::uuid),
                        (402, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (404, ARRAY[1,2,3,4]::integer[],  '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (301, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (302, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (303, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (304, ARRAY[1]::integer[],        '8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70'::uuid),
                        (110, ARRAY[1,2,3,4]::integer[],  '3c7e9a54-8b2d-4f16-a0e8-6d9b1c4f27a3'::uuid)
                )
                UPDATE tbl_role_permissions rp
                SET permissions = d.permissions,
                    is_active = TRUE,
                    is_deleted = FALSE
                FROM desired d
                WHERE rp.role_id = d.role_id AND rp.menu_id = d.menu_id;

                SELECT setval(
                    pg_get_serial_sequence('tbl_role_permissions', 'id'),
                    COALESCE((SELECT MAX(id) FROM tbl_role_permissions), 1)
                );

                SELECT setval(
                    pg_get_serial_sequence('tbl_menus', 'id'),
                    COALESCE((SELECT MAX(id) FROM tbl_menus), 1)
                );
                """);

            migrationBuilder.Sql("""
                CREATE INDEX IF NOT EXISTS "IX_tbl_mentor_invitations_course_id" ON tbl_mentor_invitations (course_id);
                CREATE INDEX IF NOT EXISTS "IX_tbl_mentor_invitations_course_id_email" ON tbl_mentor_invitations (course_id, email);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_mentor_invitations_course_id",
                table: "tbl_mentor_invitations");

            migrationBuilder.DropIndex(
                name: "IX_tbl_mentor_invitations_course_id_email",
                table: "tbl_mentor_invitations");

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 53);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 54);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 55);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 56);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 57);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 58);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 59);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 60);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 61);

            migrationBuilder.DeleteData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 62);

            migrationBuilder.DeleteData(
                table: "tbl_menus",
                keyColumn: "id",
                keyValue: 110);

            migrationBuilder.DeleteData(
                table: "tbl_roles",
                keyColumn: "id",
                keyValue: new Guid("8b3f4e12-6c9a-4d7e-b201-4a5d8e9c3f70"));

            migrationBuilder.DropColumn(
                name: "course_id",
                table: "tbl_mentor_invitations");

            migrationBuilder.DropColumn(
                name: "instructor_id",
                table: "tbl_mentor_invitations");

            migrationBuilder.Sql("DELETE FROM tbl_mentor_invitations WHERE cohort_id IS NULL;");

            migrationBuilder.AlterColumn<Guid>(
                name: "cohort_id",
                table: "tbl_mentor_invitations",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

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
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 34,
                column: "permissions",
                value: new[] { 1 });

            migrationBuilder.UpdateData(
                table: "tbl_role_permissions",
                keyColumn: "id",
                keyValue: 35,
                column: "permissions",
                value: new[] { 1 });
        }
    }
}
