using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class MakeInstituteContestUniversityNullable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_institute_contests",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contests_global_code",
                table: "tbl_institute_contests",
                column: "code",
                unique: true,
                filter: "is_deleted = false AND university_id IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contests_global_slug",
                table: "tbl_institute_contests",
                column: "slug",
                unique: true,
                filter: "is_deleted = false AND university_id IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Never discard live contest data during rollback. Global contests have no university
            // to assign when restoring the old NOT NULL schema, so fail before changing anything.
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM "tbl_institute_contests"
                        WHERE "university_id" IS NULL
                    ) THEN
                        RAISE EXCEPTION 'Cannot roll back global contests while rows without a university exist. Export or remove those contests first.';
                    END IF;
                END;
                $$;
                """);

            migrationBuilder.DropIndex(
                name: "ix_tbl_institute_contests_global_code",
                table: "tbl_institute_contests");

            migrationBuilder.DropIndex(
                name: "ix_tbl_institute_contests_global_slug",
                table: "tbl_institute_contests");

            migrationBuilder.AlterColumn<Guid>(
                name: "university_id",
                table: "tbl_institute_contests",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
