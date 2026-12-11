using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddUserProfileImageBlobKey : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "profile_image_blob_key",
                table: "tbl_users",
                type: "text",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "tbl_users",
                keyColumn: "id",
                keyValue: new Guid("b1f4c2e0-6d1a-4e7b-9c3f-5a8d2e0b74c1"),
                column: "profile_image_blob_key",
                value: null);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "profile_image_blob_key",
                table: "tbl_users");
        }
    }
}
