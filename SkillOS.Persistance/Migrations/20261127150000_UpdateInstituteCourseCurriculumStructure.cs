using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class UpdateInstituteCourseCurriculumStructure : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Add assignment_code column to tbl_course_assignments with backfill and unique index
            migrationBuilder.AddColumn<string>(
                name: "assignment_code",
                table: "tbl_course_assignments",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql(@"
                UPDATE tbl_course_assignments 
                SET assignment_code = 'ASN-' || UPPER(SUBSTRING(REPLACE(id::text, '-', ''), 1, 8))
                WHERE assignment_code = '' OR assignment_code IS NULL;
            ");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_assignments_assignment_code",
                table: "tbl_course_assignments",
                column: "assignment_code",
                unique: true,
                filter: "is_deleted = false");

            // 2. Make runtime_language nullable in tbl_course_labs
            migrationBuilder.AlterColumn<byte>(
                name: "runtime_language",
                table: "tbl_course_labs",
                type: "smallint",
                nullable: true,
                oldClrType: typeof(byte),
                oldType: "smallint",
                oldDefaultValue: (byte)1);

            // 3. Move labs and assignments from tbl_course_curriculum_lessons to tbl_course_curriculum_modules
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_lessons_lesson~",
                table: "tbl_course_assignments");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_lessons_lesson_id",
                table: "tbl_course_labs");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_labs_lesson_id",
                table: "tbl_course_labs");

            migrationBuilder.RenameColumn(
                name: "lesson_id",
                table: "tbl_course_labs",
                newName: "module_id");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_labs_lesson_id_order_index",
                table: "tbl_course_labs",
                newName: "IX_tbl_course_labs_module_id_order_index");

            migrationBuilder.RenameColumn(
                name: "lesson_id",
                table: "tbl_course_assignments",
                newName: "module_id");

            migrationBuilder.RenameIndex(
                name: "ix_tbl_course_assignments_lesson_id",
                table: "tbl_course_assignments",
                newName: "ix_tbl_course_assignments_module_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_labs_module_id",
                table: "tbl_course_labs",
                column: "module_id");

            // Migrate existing references from lesson_id to module_id
            migrationBuilder.Sql(@"
                UPDATE tbl_course_assignments a
                SET module_id = l.module_id
                FROM tbl_course_curriculum_lessons l
                WHERE a.module_id = l.id;
            ");

            migrationBuilder.Sql(@"
                UPDATE tbl_course_labs lab
                SET module_id = l.module_id
                FROM tbl_course_curriculum_lessons l
                WHERE lab.module_id = l.id;
            ");

            // Clean up any dangling records that do not match a valid module
            migrationBuilder.Sql(@"
                DELETE FROM tbl_course_assignments
                WHERE module_id NOT IN (SELECT id FROM tbl_course_curriculum_modules);
            ");

            migrationBuilder.Sql(@"
                DELETE FROM tbl_course_labs
                WHERE module_id NOT IN (SELECT id FROM tbl_course_curriculum_modules);
            ");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_modules_module~",
                table: "tbl_course_assignments",
                column: "module_id",
                principalTable: "tbl_course_curriculum_modules",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_modules_module_id",
                table: "tbl_course_labs",
                column: "module_id",
                principalTable: "tbl_course_curriculum_modules",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            // 4. Rename tbl_course_curriculum_lessons to tbl_course_curriculum_lectures and update resources
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_lessons_lesson_id",
                table: "tbl_course_resources");

            migrationBuilder.RenameTable(
                name: "tbl_course_curriculum_lessons",
                newName: "tbl_course_curriculum_lectures");

            migrationBuilder.RenameColumn(
                name: "lesson_number",
                table: "tbl_course_curriculum_lectures",
                newName: "lecture_number");

            migrationBuilder.DropColumn(
                name: "lesson_type",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropPrimaryKey(
                name: "PK_tbl_course_curriculum_lessons",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.AddPrimaryKey(
                name: "PK_tbl_course_curriculum_lectures",
                table: "tbl_course_curriculum_lectures",
                column: "id");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lessons_created_by",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lectures_created_by");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lessons_module_id_order_index",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lectures_module_id_order_index");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lessons_updated_by",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lectures_updated_by");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_course_curriculum_modules~",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_users_created_by_user_id",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_users_updated_by_user_id",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_course_curriculum_module~",
                table: "tbl_course_curriculum_lectures",
                column: "module_id",
                principalTable: "tbl_course_curriculum_modules",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_users_created_by_user_id",
                table: "tbl_course_curriculum_lectures",
                column: "created_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_users_updated_by_user_id",
                table: "tbl_course_curriculum_lectures",
                column: "updated_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.RenameColumn(
                name: "lesson_id",
                table: "tbl_course_resources",
                newName: "lecture_id");

            migrationBuilder.AlterColumn<Guid>(
                name: "lecture_id",
                table: "tbl_course_resources",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.RenameIndex(
                name: "ix_tbl_course_resources_lesson_id",
                table: "tbl_course_resources",
                newName: "ix_tbl_course_resources_lecture_id");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_lectures_lecture~",
                table: "tbl_course_resources",
                column: "lecture_id",
                principalTable: "tbl_course_curriculum_lectures",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // 1. Revert resources and lectures back to lessons
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_lectures_lecture~",
                table: "tbl_course_resources");

            migrationBuilder.RenameIndex(
                name: "ix_tbl_course_resources_lecture_id",
                table: "tbl_course_resources",
                newName: "ix_tbl_course_resources_lesson_id");

            migrationBuilder.AlterColumn<Guid>(
                name: "lecture_id",
                table: "tbl_course_resources",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.RenameColumn(
                name: "lecture_id",
                table: "tbl_course_resources",
                newName: "lesson_id");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_course_curriculum_module~",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_users_created_by_user_id",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_curriculum_lectures_tbl_users_updated_by_user_id",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.DropPrimaryKey(
                name: "PK_tbl_course_curriculum_lectures",
                table: "tbl_course_curriculum_lectures");

            migrationBuilder.AddPrimaryKey(
                name: "PK_tbl_course_curriculum_lessons",
                table: "tbl_course_curriculum_lectures",
                column: "id");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lectures_created_by",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lessons_created_by");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lectures_module_id_order_index",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lessons_module_id_order_index");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_curriculum_lectures_updated_by",
                table: "tbl_course_curriculum_lectures",
                newName: "IX_tbl_course_curriculum_lessons_updated_by");

            migrationBuilder.AddColumn<int>(
                name: "lesson_type",
                table: "tbl_course_curriculum_lectures",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.RenameColumn(
                name: "lecture_number",
                table: "tbl_course_curriculum_lectures",
                newName: "lesson_number");

            migrationBuilder.RenameTable(
                name: "tbl_course_curriculum_lectures",
                newName: "tbl_course_curriculum_lessons");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_course_curriculum_modules~",
                table: "tbl_course_curriculum_lessons",
                column: "module_id",
                principalTable: "tbl_course_curriculum_modules",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_users_created_by_user_id",
                table: "tbl_course_curriculum_lessons",
                column: "created_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_curriculum_lessons_tbl_users_updated_by_user_id",
                table: "tbl_course_curriculum_lessons",
                column: "updated_by",
                principalTable: "tbl_users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_resources_tbl_course_curriculum_lessons_lesson_id",
                table: "tbl_course_resources",
                column: "lesson_id",
                principalTable: "tbl_course_curriculum_lessons",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            // 2. Revert labs and assignments back to lesson_id
            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_modules_module~",
                table: "tbl_course_assignments");

            migrationBuilder.DropForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_modules_module_id",
                table: "tbl_course_labs");

            migrationBuilder.DropIndex(
                name: "ix_tbl_course_labs_module_id",
                table: "tbl_course_labs");

            migrationBuilder.RenameColumn(
                name: "module_id",
                table: "tbl_course_labs",
                newName: "lesson_id");

            migrationBuilder.RenameIndex(
                name: "IX_tbl_course_labs_module_id_order_index",
                table: "tbl_course_labs",
                newName: "IX_tbl_course_labs_lesson_id_order_index");

            migrationBuilder.RenameColumn(
                name: "module_id",
                table: "tbl_course_assignments",
                newName: "lesson_id");

            migrationBuilder.RenameIndex(
                name: "ix_tbl_course_assignments_module_id",
                table: "tbl_course_assignments",
                newName: "ix_tbl_course_assignments_lesson_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_labs_lesson_id",
                table: "tbl_course_labs",
                column: "lesson_id",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_assignments_tbl_course_curriculum_lessons_lesson~",
                table: "tbl_course_assignments",
                column: "lesson_id",
                principalTable: "tbl_course_curriculum_lessons",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_tbl_course_labs_tbl_course_curriculum_lessons_lesson_id",
                table: "tbl_course_labs",
                column: "lesson_id",
                principalTable: "tbl_course_curriculum_lessons",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            // 3. Revert runtime_language to non-nullable
            migrationBuilder.AlterColumn<byte>(
                name: "runtime_language",
                table: "tbl_course_labs",
                type: "smallint",
                nullable: false,
                defaultValue: (byte)1,
                oldClrType: typeof(byte),
                oldType: "smallint",
                oldNullable: true);

            // 4. Drop assignment_code and its index
            migrationBuilder.DropIndex(
                name: "IX_tbl_course_assignments_assignment_code",
                table: "tbl_course_assignments");

            migrationBuilder.DropColumn(
                name: "assignment_code",
                table: "tbl_course_assignments");
        }
    }
}
