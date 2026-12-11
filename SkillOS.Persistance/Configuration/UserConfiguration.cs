using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    // PBKDF2 hash of "Admin#SkillOS@2026". Change the password after first login; regenerate with
    // PasswordHasher.HashPasswordWithSalt if the seed credentials change.
    private const string AdminPasswordSalt = "skillos+admin+seed+salt+2026+fixed==";
    private const string AdminPasswordHash = "dEPWesZTxWykanVwFZPscL9r8h/XN9dbYMxq7xjDuK0=";

    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.Property(u => u.UserName).IsRequired().HasMaxLength(256);
        builder.Property(u => u.Email).HasMaxLength(256);
        builder.Property(u => u.Phone).HasMaxLength(20);
        builder.Property(u => u.LanguageCode).HasMaxLength(10);
        builder.Property(u => u.SignUpProvider).HasMaxLength(20);

        builder.HasIndex(u => u.UserName).IsUnique();
        builder.HasIndex(u => u.RefreshToken)
            .IsUnique()
            .HasFilter("refresh_token IS NOT NULL");
        builder.HasIndex(u => u.Phone)
            .IsUnique()
            .HasFilter("phone IS NOT NULL AND phone <> ''");

        builder.HasOne(u => u.University)
            .WithMany()
            .HasForeignKey(u => u.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);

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
            }
        );
    }
}
