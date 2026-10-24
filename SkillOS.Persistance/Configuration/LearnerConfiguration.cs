using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class LearnerConfiguration : IEntityTypeConfiguration<Learner>
{
    public void Configure(EntityTypeBuilder<Learner> builder)
    {
        builder.Property(x => x.FullName).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Location).HasMaxLength(200);

        // One-to-one, which is what puts the UNIQUE on user_id — declaring it here and not as a
        // separate HasIndex, because EF derives it from HasForeignKey on a WithOne and a second
        // declaration is just a duplicate index in the migration. Uniqueness matters more than it
        // looks: two profiles for one account resolve differently depending on row order, and show
        // up as "my name keeps changing back".
        builder.HasOne(x => x.User)
            .WithOne(u => u.Learner)
            .HasForeignKey<Learner>(x => x.UserId)
            // Cascade, unlike NotificationLog's Restrict. A profile is not an audit trail — it is
            // part of the account, and an account hard-deleted without it is a row that describes
            // nobody. Users are soft-deleted in normal operation, so this only fires on a genuine
            // hard delete.
            .OnDelete(DeleteBehavior.Cascade);
    }
}
