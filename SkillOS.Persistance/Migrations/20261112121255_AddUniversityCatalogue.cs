using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace SkillOS.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class AddUniversityCatalogue : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tbl_fields_of_study",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_fields_of_study", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_fields_of_study_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_fields_of_study_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_instructors",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    bio = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    avatar_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    is_verified = table.Column<bool>(type: "boolean", nullable: false),
                    experience_years = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    total_courses = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    total_learners = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_instructors", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_instructors_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_instructors_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_universities",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    slug = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    short_description = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    website_url = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    logo_url = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    city = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    region = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    country = table.Column<int>(type: "integer", nullable: false),
                    address = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    university_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    ownership_type = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    founded_year = table.Column<int>(type: "integer", nullable: true),
                    contact_email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    contact_phone = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    status = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    is_published = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_universities", x => x.id);
                    table.CheckConstraint("ck_tbl_universities_slug_lowercase", "slug = lower(slug)");
                    table.ForeignKey(
                        name: "fk_tbl_universities_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_universities_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_courses_detail",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    subtitle = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    language = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    category = table.Column<int>(type: "integer", nullable: false),
                    difficulty_level = table.Column<int>(type: "integer", nullable: false),
                    badge_text = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    duration_weeks = table.Column<int>(type: "integer", nullable: false),
                    total_hours = table.Column<int>(type: "integer", nullable: false),
                    total_modules = table.Column<int>(type: "integer", nullable: false),
                    base_price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    discounted_price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    discount_expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    thumbnail_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    preview_video_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    preview_video_duration = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    average_rating = table.Column<decimal>(type: "numeric(3,2)", precision: 3, scale: 2, nullable: false),
                    total_ratings = table.Column<int>(type: "integer", nullable: false),
                    total_learners = table.Column<int>(type: "integer", nullable: false),
                    is_published = table.Column<bool>(type: "boolean", nullable: false),
                    related_topics = table.Column<string>(type: "jsonb", nullable: false),
                    instructor_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_courses_detail", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_instructors_instructor_id",
                        column: x => x.instructor_id,
                        principalTable: "tbl_instructors",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_courses_detail_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programmes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    slug = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    education_level = table.Column<int>(type: "integer", nullable: false),
                    field_of_study_id = table.Column<int>(type: "integer", nullable: true),
                    duration_years = table.Column<decimal>(type: "numeric(3,1)", precision: 3, scale: 1, nullable: true),
                    program_mode = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)1),
                    tuition_fee = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: true),
                    currency = table.Column<int>(type: "integer", nullable: false, defaultValue: 356),
                    eligibility_criteria = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    degree_awarded = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    status = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)2),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_programmes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_fields_of_study_field_of_study_id",
                        column: x => x.field_of_study_id,
                        principalTable: "tbl_fields_of_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_universities_university_id",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programmes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_university_fields_of_study",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    university_id = table.Column<Guid>(type: "uuid", nullable: false),
                    field_of_study_id = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_university_fields_of_study", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_fields_of_study_field_of~",
                        column: x => x.field_of_study_id,
                        principalTable: "tbl_fields_of_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_universities_university_~",
                        column: x => x.university_id,
                        principalTable: "tbl_universities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_university_fields_of_study_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_career_outcomes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role_title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    average_salary = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_career_outcomes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_career_outcomes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_curriculum_modules",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    lesson_count_summary = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_curriculum_modules", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_modules_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_highlights",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    icon_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_highlights", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_highlights_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_projects",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    thumbnail_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    icon_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    tools_used = table.Column<string>(type: "jsonb", nullable: false),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_projects", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_projects_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_reviews",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    author_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    author_subtitle = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    author_avatar_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    rating = table.Column<int>(type: "integer", nullable: false),
                    comment = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_reviews", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_reviews_tbl_users_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programme_courses",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    programme_id = table.Column<int>(type: "integer", nullable: false),
                    course_id = table.Column<Guid>(type: "uuid", nullable: true),
                    semester = table.Column<int>(type: "integer", nullable: false),
                    course_code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    course_classification = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    credits = table.Column<decimal>(type: "numeric(4,1)", precision: 4, scale: 1, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_programme_courses", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_courses_detail_course_id",
                        column: x => x.course_id,
                        principalTable: "tbl_courses_detail",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_courses_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_programme_intakes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    programme_id = table.Column<int>(type: "integer", nullable: false),
                    intake_month = table.Column<byte>(type: "smallint", nullable: false, defaultValue: (byte)9),
                    academic_year = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    application_start_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    application_end_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    total_seats = table.Column<int>(type: "integer", nullable: true),
                    available_seats = table.Column<int>(type: "integer", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_programme_intakes", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_programmes_programme_id",
                        column: x => x.programme_id,
                        principalTable: "tbl_programmes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_programme_intakes_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "tbl_course_curriculum_lessons",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    module_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lesson_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    title = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    lesson_type = table.Column<int>(type: "integer", nullable: false),
                    duration_formatted = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    video_blob = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    is_free_preview = table.Column<bool>(type: "boolean", nullable: false),
                    order_index = table.Column<int>(type: "integer", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tbl_course_curriculum_lessons", x => x.id);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_course_curriculum_modules~",
                        column: x => x.module_id,
                        principalTable: "tbl_course_curriculum_modules",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_users_created_by_user_id",
                        column: x => x.created_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_tbl_course_curriculum_lessons_tbl_users_updated_by_user_id",
                        column: x => x.updated_by,
                        principalTable: "tbl_users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "tbl_fields_of_study",
                columns: new[] { "id", "created_at", "created_by", "display_order", "is_active", "is_deleted", "name", "slug", "updated_at", "updated_by" },
                values: new object[,]
                {
                    { 1, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 10, true, false, "Engineering & Technology", "engineering-technology", null, null },
                    { 2, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 20, true, false, "Computer Science & IT", "computer-science-it", null, null },
                    { 3, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 30, true, false, "Medicine & Health Sciences", "medicine-health-sciences", null, null },
                    { 4, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 40, true, false, "Business & Management", "business-management", null, null },
                    { 5, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 50, true, false, "Law & Legal Studies", "law-legal-studies", null, null },
                    { 6, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 60, true, false, "Natural Sciences", "natural-sciences", null, null },
                    { 7, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 70, true, false, "Mathematics & Statistics", "mathematics-statistics", null, null },
                    { 8, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 80, true, false, "Architecture & Urban Planning", "architecture-urban-planning", null, null },
                    { 9, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 90, true, false, "Arts, Design & Creative Studies", "arts-design-creative-studies", null, null },
                    { 10, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 100, true, false, "Education", "education", null, null },
                    { 11, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 110, true, false, "Social Sciences & Humanities", "social-sciences-humanities", null, null },
                    { 12, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 120, true, false, "Psychology & Counselling", "psychology-counselling", null, null },
                    { 13, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 130, true, false, "Agriculture & Veterinary Sciences", "agriculture-veterinary-sciences", null, null },
                    { 14, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 140, true, false, "Environmental & Earth Sciences", "environmental-earth-sciences", null, null },
                    { 15, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 150, true, false, "Languages & Linguistics", "languages-linguistics", null, null },
                    { 16, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 160, true, false, "Communication & Media Studies", "communication-media-studies", null, null },
                    { 17, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 170, true, false, "Hospitality, Tourism & Sports", "hospitality-tourism-sports", null, null },
                    { 18, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 180, true, false, "Religion, Philosophy & Ethics", "religion-philosophy-ethics", null, null },
                    { 19, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 190, true, false, "Social Work & Community Services", "social-work-community-services", null, null },
                    { 20, new DateTime(2025, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, 200, true, false, "Vocational", "vocational", null, null }
                });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_course_id_order_index",
                table: "tbl_course_career_outcomes",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_created_by",
                table: "tbl_course_career_outcomes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_career_outcomes_updated_by",
                table: "tbl_course_career_outcomes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_created_by",
                table: "tbl_course_curriculum_lessons",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_module_id_order_index",
                table: "tbl_course_curriculum_lessons",
                columns: new[] { "module_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_lessons_updated_by",
                table: "tbl_course_curriculum_lessons",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_course_id_order_index",
                table: "tbl_course_curriculum_modules",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_created_by",
                table: "tbl_course_curriculum_modules",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_curriculum_modules_updated_by",
                table: "tbl_course_curriculum_modules",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_course_id_type_order_index",
                table: "tbl_course_highlights",
                columns: new[] { "course_id", "type", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_created_by",
                table: "tbl_course_highlights",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_highlights_updated_by",
                table: "tbl_course_highlights",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_course_id_order_index",
                table: "tbl_course_projects",
                columns: new[] { "course_id", "order_index" });

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_created_by",
                table: "tbl_course_projects",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_projects_updated_by",
                table: "tbl_course_projects",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_course_reviews_course_id",
                table: "tbl_course_reviews",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_reviews_created_by",
                table: "tbl_course_reviews",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_course_reviews_updated_by",
                table: "tbl_course_reviews",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_category",
                table: "tbl_courses_detail",
                column: "category");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_created_by",
                table: "tbl_courses_detail",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_courses_detail_instructor_id",
                table: "tbl_courses_detail",
                column: "instructor_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_slug",
                table: "tbl_courses_detail",
                column: "slug",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_courses_detail_updated_by",
                table: "tbl_courses_detail",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_created_by",
                table: "tbl_fields_of_study",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_display_order",
                table: "tbl_fields_of_study",
                column: "display_order");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_slug",
                table: "tbl_fields_of_study",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_fields_of_study_updated_by",
                table: "tbl_fields_of_study",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_instructors_created_by",
                table: "tbl_instructors",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_instructors_updated_by",
                table: "tbl_instructors",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programme_courses_course_id",
                table: "tbl_programme_courses",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_created_by",
                table: "tbl_programme_courses",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_programme_id_semester_course_code",
                table: "tbl_programme_courses",
                columns: new[] { "programme_id", "semester", "course_code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_courses_updated_by",
                table: "tbl_programme_courses",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_intakes_created_by",
                table: "tbl_programme_intakes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programme_intakes_programme_id",
                table: "tbl_programme_intakes",
                column: "programme_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programme_intakes_updated_by",
                table: "tbl_programme_intakes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_created_by",
                table: "tbl_programmes",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_education_level",
                table: "tbl_programmes",
                column: "education_level");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programmes_field_of_study_id",
                table: "tbl_programmes",
                column: "field_of_study_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_program_mode",
                table: "tbl_programmes",
                column: "program_mode");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_status",
                table: "tbl_programmes",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_programmes_university_id",
                table: "tbl_programmes",
                column: "university_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_university_id_slug",
                table: "tbl_programmes",
                columns: new[] { "university_id", "slug" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_programmes_updated_by",
                table: "tbl_programmes",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_country",
                table: "tbl_universities",
                column: "country");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_created_by",
                table: "tbl_universities",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_ownership_type",
                table: "tbl_universities",
                column: "ownership_type");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_slug",
                table: "tbl_universities",
                column: "slug",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_status",
                table: "tbl_universities",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_university_type",
                table: "tbl_universities",
                column: "university_type");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_universities_updated_by",
                table: "tbl_universities",
                column: "updated_by");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_created_by",
                table: "tbl_university_fields_of_study",
                column: "created_by");

            migrationBuilder.CreateIndex(
                name: "ix_tbl_university_fields_of_study_field_of_study_id",
                table: "tbl_university_fields_of_study",
                column: "field_of_study_id");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_university_id_field_of_study~",
                table: "tbl_university_fields_of_study",
                columns: new[] { "university_id", "field_of_study_id" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "IX_tbl_university_fields_of_study_updated_by",
                table: "tbl_university_fields_of_study",
                column: "updated_by");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tbl_course_career_outcomes");

            migrationBuilder.DropTable(
                name: "tbl_course_curriculum_lessons");

            migrationBuilder.DropTable(
                name: "tbl_course_highlights");

            migrationBuilder.DropTable(
                name: "tbl_course_projects");

            migrationBuilder.DropTable(
                name: "tbl_course_reviews");

            migrationBuilder.DropTable(
                name: "tbl_programme_courses");

            migrationBuilder.DropTable(
                name: "tbl_programme_intakes");

            migrationBuilder.DropTable(
                name: "tbl_university_fields_of_study");

            migrationBuilder.DropTable(
                name: "tbl_course_curriculum_modules");

            migrationBuilder.DropTable(
                name: "tbl_programmes");

            migrationBuilder.DropTable(
                name: "tbl_courses_detail");

            migrationBuilder.DropTable(
                name: "tbl_fields_of_study");

            migrationBuilder.DropTable(
                name: "tbl_universities");

            migrationBuilder.DropTable(
                name: "tbl_instructors");
        }
    }
}
