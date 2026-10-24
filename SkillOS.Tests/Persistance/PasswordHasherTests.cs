using SkillOS.Persistance.Common;
using Xunit;

namespace SkillOS.Tests.Persistance;

public class PasswordHasherTests
{
    // Must match UserConfiguration's seeded admin credentials exactly. If the seed changes,
    // this test is the thing that catches a hash/salt that no longer verifies — i.e. an
    // admin account nobody can log into on a fresh database.
    private const string SeedPassword = "Admin#SkillOS@2026";
    private const string SeedSalt     = "skillos+admin+seed+salt+2026+fixed==";
    private const string SeedHash     = "dEPWesZTxWykanVwFZPscL9r8h/XN9dbYMxq7xjDuK0=";

    [Fact]
    public void SeededAdminPassword_VerifiesAgainstSeededHash()
    {
        Assert.True(PasswordHasher.VerifyPassword(SeedPassword, SeedHash, SeedSalt));
    }

    [Fact]
    public void VerifyPassword_ReturnsFalse_ForWrongPassword()
    {
        Assert.False(PasswordHasher.VerifyPassword("WrongPassword123", SeedHash, SeedSalt));
    }

    [Fact]
    public void HashPasswordWithSalt_ProducesVerifiableHash()
    {
        var (hash, salt) = PasswordHasher.HashPasswordWithSalt("SomeP@ssw0rd!");

        Assert.True(PasswordHasher.VerifyPassword("SomeP@ssw0rd!", hash, salt));
        Assert.False(PasswordHasher.VerifyPassword("SomeP@ssw0rd", hash, salt));
    }

    [Fact]
    public void HashPasswordWithSalt_ProducesDifferentSaltsPerCall()
    {
        var (hashA, saltA) = PasswordHasher.HashPasswordWithSalt("SamePassword1!");
        var (hashB, saltB) = PasswordHasher.HashPasswordWithSalt("SamePassword1!");

        // A per-user random salt is what stops one rainbow table from covering every account.
        Assert.NotEqual(saltA, saltB);
        Assert.NotEqual(hashA, hashB);
    }
}
