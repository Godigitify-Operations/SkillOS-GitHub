using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddInstituteContestMonitorTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_announcements",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    message = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    sent_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sent_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_announcements", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_institute_contests_~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_users_created_by_us~",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_announcements_tbl_users_updated_by_us~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_participants",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_name_snapshot = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    initials_snapshot = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    roll_number_snapshot = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    section_snapshot = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    joined_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    last_active_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    total_score = table.Column<int>(type: "integer", nullable: false),
                    penalty_seconds = table.Column<int>(type: "integer", nullable: false),
                    tab_switches = table.Column<int>(type: "integer", nullable: false),
                    integrity_note = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_participants", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_institute_contests_c~",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_users_updated_by_use~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_participants_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_integrity_alerts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    participant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_name_snapshot = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    roll_number_snapshot = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    severity = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    signal = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    detail = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    detected_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    is_resolved = table.Column<bool>(type: "boolean", nullable: false),
                    resolved_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    resolved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_integrity_alerts", x => x.id);
                    table.ForeignKey(
                        name: "fk_contest_integrity_alerts_contest",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_integrity_alerts_participant",
                        column: x => x.participant_id,
                        principalTable: "tbl_institute_contest_participants",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_integrity_alerts_tbl_users_updated_by~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_integrity_alerts_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_institute_contest_submissions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contest_id = table.Column<Guid>(type: "uuid", nullable: false),
                    problem_id = table.Column<Guid>(type: "uuid", nullable: false),
                    participant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    problem_code_snapshot = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    problem_title_snapshot = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    language = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    verdict = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    runtime_ms = table.Column<int>(type: "integer", nullable: false),
                    minutes_elapsed = table.Column<int>(type: "integer", nullable: false),
                    submitted_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_institute_contest_submissions", x => x.id);
                    table.ForeignKey(
                        name: "fk_contest_submissions_contest",
                        column: x => x.contest_id,
                        principalTable: "tbl_institute_contests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_submissions_participant",
                        column: x => x.participant_id,
                        principalTable: "tbl_institute_contest_participants",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_contest_submissions_problem",
                        column: x => x.problem_id,
                        principalTable: "tbl_institute_contest_problems",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_submissions_tbl_users_updated_by_user~",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_institute_contest_submissions_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_contest_id_sent_at_utc",
                table: "tbl_institute_contest_announcements",
                columns: new[] { "contest_id", "sent_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_created_by",
                table: "tbl_institute_contest_announcements",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_announcements_updated_by",
                table: "tbl_institute_contest_announcements",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_contest_id_is_resolv~",
                table: "tbl_institute_contest_integrity_alerts",
                columns: new[] { "contest_id", "is_resolved", "detected_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_created_by",
                table: "tbl_institute_contest_integrity_alerts",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_integrity_alerts_participant_id",
                table: "tbl_institute_contest_integrity_alerts",
                column: "participant_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_integrity_alerts_updated_by",
                table: "tbl_institute_contest_integrity_alerts",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_contest_id_user_id",
                table: "tbl_institute_contest_participants",
                columns: new[] { "contest_id", "user_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_created_by",
                table: "tbl_institute_contest_participants",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_participants_updated_by",
                table: "tbl_institute_contest_participants",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_contest_id_submitted_at_u~",
                table: "tbl_institute_contest_submissions",
                columns: new[] { "contest_id", "submitted_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_created_by",
                table: "tbl_institute_contest_submissions",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_submissions_participant_id",
                table: "tbl_institute_contest_submissions",
                column: "participant_id");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_institute_contest_submissions_problem_id",
                table: "tbl_institute_contest_submissions",
                column: "problem_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_institute_contest_submissions_updated_by",
                table: "tbl_institute_contest_submissions",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_institute_contest_announcements");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_integrity_alerts");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_submissions");

            migrationBuilder.DropTable(
                name: "tbl_institute_contest_participants");
        }
    }
}
