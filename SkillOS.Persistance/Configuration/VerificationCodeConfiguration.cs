using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class VerificationCodeConfiguration : IEntityTypeConfiguration<VerificationCode>
{
    public void Configure(EntityTypeBuilder<VerificationCode> builder)
    {
        // 256 matches User.Email; a phone never approaches it, and one column serves both.
        builder.Property(x => x.Destination).IsRequired().HasMaxLength(256);

        // Base64 of 32 bytes is 44 characters. 100 leaves room for a future hash without a
        // migration, and costs nothing on a varchar in Postgres.
        builder.Property(x => x.CodeHash).IsRequired().HasMaxLength(100);
        builder.Property(x => x.CodeSalt).IsRequired().HasMaxLength(100);

        // Every read this table gets: "the newest live code for this address on this channel".
        // Both the verify path and the resend-cooldown check run it, on every send and every
        // attempt, so it is the one index that has to exist.
        builder.HasIndex(x => new { x.Channel, x.Destination, x.CreatedAt })
            .IsDescending(false, false, true);

        // For sweeping expired rows. Nothing sweeps them yet — see the note in docs/registration.md
        // on why that is a Hangfire job and not a delete inside the request.
        builder.HasIndex(x => x.ExpiresAt);
    }
}
