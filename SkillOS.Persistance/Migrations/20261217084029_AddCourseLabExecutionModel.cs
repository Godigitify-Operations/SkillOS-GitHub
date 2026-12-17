using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using SkillOS.Domain.InstituteContests;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddCourseLabExecutionModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<ProblemFunctionSignature>(
                name: "function_signature",
                table: "tbl_course_labs",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<Dictionary<string, string>>(
                name: "runner_templates",
                table: "tbl_course_labs",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "function_signature",
                table: "tbl_course_labs");

            migrationBuilder.DropColumn(
                name: "runner_templates",
                table: "tbl_course_labs");
        }
    }
}
