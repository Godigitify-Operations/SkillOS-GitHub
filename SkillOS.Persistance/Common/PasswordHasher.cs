using System.Security.Cryptography;
using System.Text;

namespace SkillOS.Persistance.Common;

/// <summary>
/// Static utility class for password hashing and salt generation using PBKDF2 algorithm.
/// </summary>
public static class PasswordHasher
{
    private const int SaltSize = 32; // 256 bits
    private const int HashSize = 32; // 256 bits
    private const int Iterations = 100000; // PBKDF2 iteration count (recommended: 100,000+)

    /// <summary>
    /// Generates a cryptographically secure random salt.
    /// </summary>
    /// <returns>A base64-encoded salt string.</returns>
    public static string GenerateSalt()
    {
        using var rng = RandomNumberGenerator.Create();
        var saltBytes = new byte[SaltSize];
        rng.GetBytes(saltBytes);
        return Convert.ToBase64String(saltBytes);
    }

    /// <summary>
    /// Hashes a password with a given salt using PBKDF2 algorithm.
    /// </summary>
    /// <param name="password">The plain text password to hash.</param>
    /// <param name="salt">The salt to use for hashing (base64-encoded string).</param>
    /// <returns>A base64-encoded hash string.</returns>
    /// <exception cref="ArgumentNullException">Thrown when password or salt is null or empty.</exception>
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

    /// <summary>
    /// Hashes a password and generates a new salt automatically.
    /// </summary>
    /// <param name="password">The plain text password to hash.</param>
    /// <returns>A tuple containing the hash (base64-encoded) and salt (base64-encoded).</returns>
    /// <exception cref="ArgumentNullException">Thrown when password is null or empty.</exception>
    public static (string Hash, string Salt) HashPasswordWithSalt(string password)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentNullException(nameof(password), "Password cannot be null or empty.");

        var salt = GenerateSalt();
        var hash = HashPassword(password, salt);

        return (hash, salt);
    }

    /// <summary>
    /// Verifies a password against a stored hash and salt.
    /// </summary>
    /// <param name="password">The plain text password to verify.</param>
    /// <param name="storedHash">The stored password hash (base64-encoded string).</param>
    /// <param name="storedSalt">The stored salt (base64-encoded string).</param>
    /// <returns>True if the password matches the hash; otherwise, false.</returns>
    /// <exception cref="ArgumentNullException">Thrown when any parameter is null or empty.</exception>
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
            // If hashing fails (e.g., invalid salt format), return false
            return false;
        }
    }
}

