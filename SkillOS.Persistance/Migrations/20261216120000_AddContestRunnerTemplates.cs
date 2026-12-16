using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SkillOS.Persistance;

namespace SkillOS.Persistance.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261216120000_AddContestRunnerTemplates")]
public sealed class AddContestRunnerTemplates : Migration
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
