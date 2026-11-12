using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class UniversityConfiguration : IEntityTypeConfiguration<University>
{
    public void Configure(EntityTypeBuilder<University> builder)
    {
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("ck_tbl_universities_slug_lowercase", "slug = lower(slug)");
        });

        // Identity & Copy
        builder.Property(x => x.Name).IsRequired().HasMaxLength(250);
        builder.Property(x => x.Slug).IsRequired().HasMaxLength(250);
        builder.Property(x => x.ShortDescription).IsRequired().HasMaxLength(300);
        builder.Property(x => x.WebsiteUrl).HasMaxLength(1000);
        builder.Property(x => x.LogoUrl).HasMaxLength(1000);

        // Location
        builder.Property(x => x.City).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Region).HasMaxLength(150);
        builder.Property(x => x.Country).IsRequired();
        builder.Property(x => x.Address).HasMaxLength(500);

        // Classification & Contact
        builder.Property(x => x.UniversityType)
            .HasDefaultValue(UniversityType.University)
            .HasSentinel((UniversityType)0);
        builder.Property(x => x.OwnershipType)
            .HasDefaultValue(OwnershipType.Public)
            .HasSentinel((OwnershipType)0);
        builder.Property(x => x.ContactEmail).HasMaxLength(255);
        builder.Property(x => x.ContactPhone).HasMaxLength(50);

        // Lifecycle
        builder.Property(x => x.Status)
            .HasDefaultValue(UniversityStatus.Draft)
            .HasSentinel((UniversityStatus)0);
        builder.Property(x => x.IsPublished).HasDefaultValue(false);

        // Indexes
        builder.HasIndex(x => x.Slug).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => x.Country);
        builder.HasIndex(x => x.UniversityType);
        builder.HasIndex(x => x.OwnershipType);
        builder.HasIndex(x => x.Status);
    }
}
