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
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
