using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
namespace SkillOS.Persistance.Configuration.Courses;
public class LearnerLectureProgressConfiguration : IEntityTypeConfiguration<LearnerLectureProgress>
{
    public void Configure(EntityTypeBuilder<LearnerLectureProgress> b)
    {
        b.HasIndex(x => new { x.LearnerId, x.ProgrammeCourseId, x.LectureId }).IsUnique();
        b.HasOne(x => x.Learner).WithMany().HasForeignKey(x => x.LearnerId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.ProgrammeCourse).WithMany().HasForeignKey(x => x.ProgrammeCourseId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Lecture).WithMany().HasForeignKey(x => x.LectureId).OnDelete(DeleteBehavior.Restrict);
        b.ToTable(t => t.HasCheckConstraint("ck_lecture_progress_positions", "last_position_seconds >= 0 AND furthest_position_seconds >= last_position_seconds"));
    }
}
public class CourseAnnouncementConfiguration : IEntityTypeConfiguration<CourseAnnouncement>
{
    public void Configure(EntityTypeBuilder<CourseAnnouncement> b)
    {
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Body).HasMaxLength(20000).IsRequired();
        b.HasIndex(x => new { x.ProgrammeCourseId, x.IsPublished, x.PublishedAt });
        b.HasOne(x => x.ProgrammeCourse).WithMany().HasForeignKey(x => x.ProgrammeCourseId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.AuthorUser).WithMany().HasForeignKey(x => x.AuthorUserId).OnDelete(DeleteBehavior.Restrict);
    }
}
