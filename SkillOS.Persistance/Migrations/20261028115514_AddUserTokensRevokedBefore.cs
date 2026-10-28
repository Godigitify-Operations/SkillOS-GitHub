using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddUserTokensRevokedBefore : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "tokens_revoked_before",
                table: "tbl_users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "tbl_users",
                keyColumn: "id",
                keyValue: new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1"),
                column: "tokens_revoked_before",
                value: null);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "tokens_revoked_before",
                table: "tbl_users");
        }
    }
}
