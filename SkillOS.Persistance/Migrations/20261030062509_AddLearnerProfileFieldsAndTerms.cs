using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddLearnerProfileFieldsAndTerms : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "first_name",
                table: "tbl_learners",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "last_name",
                table: "tbl_learners",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "terms_accepted_at",
                table: "tbl_learners",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "first_name",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "last_name",
                table: "tbl_learners");

            migrationBuilder.DropColumn(
                name: "terms_accepted_at",
                table: "tbl_learners");
        }
    }
}
