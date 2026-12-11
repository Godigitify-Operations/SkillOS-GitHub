using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class VerificationCodeConfiguration : IEntityTypeConfiguration<VerificationCode>
{
    public void Configure(EntityTypeBuilder<VerificationCode> builder)
    {
        builder.Property(x => x.Destination).IsRequired().HasMaxLength(256);

        builder.Property(x => x.CodeHash).IsRequired().HasMaxLength(100);
        builder.Property(x => x.CodeSalt).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Provider).HasMaxLength(20);

        // The newest live code for an address and channel — run on every send and attempt.
        builder.HasIndex(x => new { x.Channel, x.Destination, x.CreatedAt })
            .IsDescending(false, false, true);

        // For sweeping expired rows (no sweeper yet; see docs/registration.md).
        builder.HasIndex(x => x.ExpiresAt);
    }
}
