using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    // Precomputed PBKDF2-SHA256 (100,000 iterations, 32-byte key) for "Admin#SkillOS@2026".
    // Seeded so the first login works on a fresh database — CHANGE THIS PASSWORD AFTER FIRST LOGIN.
    // Regenerate with PasswordHasher.HashPasswordWithSalt(...) if you change the seed credentials;
    // PasswordHasherTests pins these values.
    private const string AdminPasswordSalt = "skillos+admin+seed+salt+2026+fixed==";
    private const string AdminPasswordHash = "dEPWesZTxWykanVwFZPscL9r8h/XN9dbYMxq7xjDuK0=";

    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.Property(u => u.UserName).IsRequired().HasMaxLength(256);
        builder.Property(u => u.Email).HasMaxLength(256);
        builder.Property(u => u.Phone).HasMaxLength(20);
        builder.Property(u => u.LanguageCode).HasMaxLength(10);

        builder.HasIndex(u => u.UserName).IsUnique();
        builder.HasIndex(u => u.RefreshToken)
            .IsUnique()
            .HasFilter("refresh_token IS NOT NULL");
        builder.HasIndex(u => u.Phone)
            .IsUnique()
            .HasFilter("phone IS NOT NULL AND phone <> ''");

        var adminUserName = "admin@techlearns.com";

        builder.HasData(
            new User
            {
                Id = SeedData.AdminUserId,
                Email = adminUserName,
                UserName = adminUserName,
                PasswordHash = AdminPasswordHash,
                PasswordSalt = AdminPasswordSalt,
                IsActive = true,
                CreatedBy = null,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new User
            {
                Id = SeedData.InstituteAdminUserId,
                Email = "institute.admin@techlearns.com",
                UserName = "institute.admin@techlearns.com",
                PasswordHash = AdminPasswordHash,
                PasswordSalt = AdminPasswordSalt,
                IsActive = true,
                CreatedBy = null,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            }
        );
    }
}
