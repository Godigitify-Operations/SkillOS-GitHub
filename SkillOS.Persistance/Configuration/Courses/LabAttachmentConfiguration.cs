using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class LabAttachmentConfiguration : IEntityTypeConfiguration<LabAttachment>
{
    public void Configure(EntityTypeBuilder<LabAttachment> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.Url).IsRequired().HasMaxLength(2000);

        builder.Property(x => x.Type)
            .IsRequired()
            .HasDefaultValue(AttachmentType.File)
            .HasSentinel((AttachmentType)0);

        builder.HasIndex(x => x.LabId);

        builder.HasOne(x => x.Lab)
            .WithMany(l => l.Attachments)
            .HasForeignKey(x => x.LabId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

