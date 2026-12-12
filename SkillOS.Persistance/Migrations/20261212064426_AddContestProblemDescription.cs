using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddContestProblemDescription : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "description",
                table: "tbl_institute_contest_problems",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "description",
                table: "tbl_institute_contest_problems");
        }
    }
}
