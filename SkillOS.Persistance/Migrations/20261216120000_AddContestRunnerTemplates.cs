using Microsoft.EntityFrameworkCore.Migrations;

namespace SkillOS.Persistance.Migrations;

public partial class AddContestRunnerTemplates : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<Dictionary<string, string>>(
            name: "runner_templates",
            table: "tbl_institute_contest_problems",
            type: "jsonb",
            nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "runner_templates",
            table: "tbl_institute_contest_problems");
    }
}
