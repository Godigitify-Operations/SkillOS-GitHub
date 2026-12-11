using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddUserSignUpProviderAndConnectedAccounts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "git_hub_url",
                table: "tbl_users",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "linked_in_url",
                table: "tbl_users",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "portfolio_url",
                table: "tbl_users",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "sign_up_provider",
                table: "tbl_users",
                type: "text",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "tbl_users",
                keyColumn: "id",
                keyValue: new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1"),
                columns: new[] { "git_hub_url", "linked_in_url", "portfolio_url", "sign_up_provider" },
                values: new object[] { null, null, null, null });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "git_hub_url",
                table: "tbl_users");

            migrationBuilder.DropColumn(
                name: "linked_in_url",
                table: "tbl_users");

            migrationBuilder.DropColumn(
                name: "portfolio_url",
                table: "tbl_users");

            migrationBuilder.DropColumn(
                name: "sign_up_provider",
                table: "tbl_users");
        }
    }
}
