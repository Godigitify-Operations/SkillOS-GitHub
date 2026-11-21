using System.Security.Cryptography;
using System.Text;

namespace SkillOS.Persistance.Common;

/// <summary>PBKDF2 password hashing.</summary>
public static class PasswordHasher
{
    private const int SaltSize = 32; // 256 bits
    private const int HashSize = 32; // 256 bits
    private const int Iterations = 100000;

    public static string GenerateSalt()
    {
        using var rng = RandomNumberGenerator.Create();
        var saltBytes = new byte[SaltSize];
        rng.GetBytes(saltBytes);
        return Convert.ToBase64String(saltBytes);
    }

    public static string HashPassword(string password, string salt)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentNullException(nameof(password), "Password cannot be null or empty.");

        if (string.IsNullOrWhiteSpace(salt))
            throw new ArgumentNullException(nameof(salt), "Salt cannot be null or empty.");

        var saltBytes = Convert.FromBase64String(salt);
        var passwordBytes = Encoding.UTF8.GetBytes(password);

        var hashBytes = Rfc2898DeriveBytes.Pbkdf2(passwordBytes, saltBytes, Iterations, HashAlgorithmName.SHA256, HashSize);

        return Convert.ToBase64String(hashBytes);
    }

    public static (string Hash, string Salt) HashPasswordWithSalt(string password)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentNullException(nameof(password), "Password cannot be null or empty.");

        var salt = GenerateSalt();
        var hash = HashPassword(password, salt);

        return (hash, salt);
    }

    public static bool VerifyPassword(string password, string storedHash, string storedSalt)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentNullException(nameof(password), "Password cannot be null or empty.");

        if (string.IsNullOrWhiteSpace(storedHash))
            throw new ArgumentNullException(nameof(storedHash), "Stored hash cannot be null or empty.");

        if (string.IsNullOrWhiteSpace(storedSalt))
            throw new ArgumentNullException(nameof(storedSalt), "Stored salt cannot be null or empty.");

        try
        {
            var computedHash = HashPassword(password, storedSalt);
            return computedHash == storedHash;
        }
        catch
        {
            return false;
        }
    }
}

