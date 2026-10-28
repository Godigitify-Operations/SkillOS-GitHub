using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class UpdateUserIndexesUnique : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_users_refresh_token",
                table: "tbl_users");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_phone",
                table: "tbl_users",
                column: "phone",
                unique: true,
                filter: "phone IS NOT NULL AND phone <> ''");

            // One-time data migration: ensure any pre-existing plaintext refresh tokens in Postgres are hashed to SHA-256 hex
            migrationBuilder.Sql("UPDATE tbl_users SET refresh_token = encode(sha256(refresh_token::bytea), 'hex') WHERE refresh_token IS NOT NULL AND length(refresh_token) <> 64;");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_refresh_token",
                table: "tbl_users",
                column: "refresh_token",
                unique: true,
                filter: "refresh_token IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_users_phone",
                table: "tbl_users");

            migrationBuilder.DropIndex(
                name: "IX_tbl_users_refresh_token",
                table: "tbl_users");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_users_refresh_token",
                table: "tbl_users",
                column: "refresh_token",
                filter: "refresh_token IS NOT NULL");
        }
    }
}
