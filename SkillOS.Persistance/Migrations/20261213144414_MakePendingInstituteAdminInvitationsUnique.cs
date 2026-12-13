using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class MakePendingInstituteAdminInvitationsUnique : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_institute_admin_invitations_university_id_email",
                table: "tbl_institute_admin_invitations");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_university_id_email",
                table: "tbl_institute_admin_invitations",
                columns: new[] { "university_id", "email" },
                unique: true,
                filter: "status = 1 AND is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_tbl_institute_admin_invitations_university_id_email",
                table: "tbl_institute_admin_invitations");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_admin_invitations_university_id_email",
                table: "tbl_institute_admin_invitations",
                columns: new[] { "university_id", "email" });
        }
    }
}
