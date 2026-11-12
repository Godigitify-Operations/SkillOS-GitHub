using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class FieldOfStudyConfiguration : IEntityTypeConfiguration<FieldOfStudy>
{
    private static readonly DateTime SeedCreatedAt = new(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<FieldOfStudy> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Slug).IsRequired().HasMaxLength(200);

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => x.DisplayOrder);

        builder.HasData(
            new FieldOfStudy { Id = 1, Name = "Engineering & Technology", Slug = "engineering-technology", DisplayOrder = 10, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 2, Name = "Computer Science & IT", Slug = "computer-science-it", DisplayOrder = 20, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 3, Name = "Medicine & Health Sciences", Slug = "medicine-health-sciences", DisplayOrder = 30, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 4, Name = "Business & Management", Slug = "business-management", DisplayOrder = 40, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 5, Name = "Law & Legal Studies", Slug = "law-legal-studies", DisplayOrder = 50, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 6, Name = "Natural Sciences", Slug = "natural-sciences", DisplayOrder = 60, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 7, Name = "Mathematics & Statistics", Slug = "mathematics-statistics", DisplayOrder = 70, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 8, Name = "Architecture & Urban Planning", Slug = "architecture-urban-planning", DisplayOrder = 80, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 9, Name = "Arts, Design & Creative Studies", Slug = "arts-design-creative-studies", DisplayOrder = 90, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 10, Name = "Education", Slug = "education", DisplayOrder = 100, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 11, Name = "Social Sciences & Humanities", Slug = "social-sciences-humanities", DisplayOrder = 110, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 12, Name = "Psychology & Counselling", Slug = "psychology-counselling", DisplayOrder = 120, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 13, Name = "Agriculture & Veterinary Sciences", Slug = "agriculture-veterinary-sciences", DisplayOrder = 130, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 14, Name = "Environmental & Earth Sciences", Slug = "environmental-earth-sciences", DisplayOrder = 140, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 15, Name = "Languages & Linguistics", Slug = "languages-linguistics", DisplayOrder = 150, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 16, Name = "Communication & Media Studies", Slug = "communication-media-studies", DisplayOrder = 160, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 17, Name = "Hospitality, Tourism & Sports", Slug = "hospitality-tourism-sports", DisplayOrder = 170, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 18, Name = "Religion, Philosophy & Ethics", Slug = "religion-philosophy-ethics", DisplayOrder = 180, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 19, Name = "Social Work & Community Services", Slug = "social-work-community-services", DisplayOrder = 190, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true },
            new FieldOfStudy { Id = 20, Name = "Vocational", Slug = "vocational", DisplayOrder = 200, CreatedAt = SeedCreatedAt, IsDeleted = false, IsActive = true }
        );
    }
}

