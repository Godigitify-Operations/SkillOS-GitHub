using Microsoft.EntityFrameworkCore.Migrations;
using SkillOS.Domain.InstituteContests;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddContestProblemFunctionSignature : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<ProblemFunctionSignature>(
                name: "function_signature",
                table: "tbl_institute_contest_problems",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "function_signature",
                table: "tbl_institute_contest_problems");
        }
    }
}
