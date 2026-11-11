using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Catalog;

namespace SkillOS.Persistance.Configuration;

public class TechRoleConfiguration : IEntityTypeConfiguration<TechRole>
{
    public void Configure(EntityTypeBuilder<TechRole> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Description).HasMaxLength(500);

        builder.HasIndex(x => x.Title);
        builder.HasIndex(x => x.Category);
    }
}
