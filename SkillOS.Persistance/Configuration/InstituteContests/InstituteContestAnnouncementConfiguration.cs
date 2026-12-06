using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestAnnouncementConfiguration : IEntityTypeConfiguration<InstituteContestAnnouncement>
{
    public void Configure(EntityTypeBuilder<InstituteContestAnnouncement> builder)
    {
        builder.ToTable("tbl_institute_contest_announcements");

        builder.Property(x => x.Message).IsRequired().HasMaxLength(1000);

        builder.HasIndex(x => new { x.ContestId, x.SentAtUtc });

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.Announcements)
            .HasForeignKey(x => x.ContestId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
