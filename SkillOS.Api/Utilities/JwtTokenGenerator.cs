using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using SkillOS.Domain.User;
using SkillOS.Services.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace SkillOS.Api.Utilities;

public static class JwtTokenGenerator
{
    // Resolved ONCE at Initialize() — never re-read from IConfiguration at request time.
    // This guarantees the token generator always uses the same key that was loaded at startup,
    // matching the IssuerSigningKey baked into AddJwtBearer's TokenValidationParameters.
    private static string _secretKey        = string.Empty;
    private static string _issuer           = string.Empty;
    private static string _audience         = string.Empty;
    private static int    _expirationMinutes = 60;

    /// <summary>
    /// Safe diagnostic preview of the active signing key.
    /// Shows the first 8 characters and total length — never the full secret.
    /// Compare this at startup against what AddJwtBearer loaded to confirm they match.
    /// </summary>
    public static string KeyPreview => _secretKey.Length >= 8
        ? $"{_secretKey[..8]}... ({_secretKey.Length} chars)"
        : "(key not initialized — call JwtTokenGenerator.Initialize() at startup)";

    /// <summary>
    /// Copies the JWT settings out of the bound configuration at startup.
    /// Must be called before the first login request.
    ///
    /// It takes <see cref="AppConfiguration"/> rather than <c>IConfiguration</c> so this class and
    /// the bearer middleware cannot resolve the key differently — they are handed the same object.
    /// The values are copied into statics because this type is called from handlers as a static, and
    /// re-reading configuration per token is work that only creates a window for them to disagree.
    /// </summary>
    public static void Initialize(AppConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        // Non-empty by the time this runs: AppConfiguration.Validate() refuses to start without it.
        _secretKey = configuration.Jwt.SecretKey;
        _issuer = configuration.Jwt.Issuer;
        _audience = configuration.Jwt.Audience;
        _expirationMinutes = configuration.Jwt.TokenExpirationMinutes;
    }

    /// <summary>
    /// Generates a signed JWT access token for the given user.
    /// The token is signed with the key resolved at Initialize() time.
    /// </summary>
    public static string GenerateToken(User user)
    {
        if (string.IsNullOrEmpty(_secretKey))
            throw new InvalidOperationException(
                "JwtTokenGenerator is not initialized. Call Initialize() during application startup.");

        var key         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var now = DateTime.UtcNow;

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub,        user.Id.ToString()),
            new(JwtRegisteredClaimNames.UniqueName, user.UserName),
            new(JwtRegisteredClaimNames.Jti,        Guid.NewGuid().ToString()),
            new(JwtRegisteredClaimNames.Iat,        new DateTimeOffset(now).ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64),
            new("iat_ms",                           new DateTimeOffset(now).ToUnixTimeMilliseconds().ToString(), ClaimValueTypes.Integer64),
            new("iat_ticks",                        now.Ticks.ToString(), ClaimValueTypes.Integer64),
            new(ClaimTypes.NameIdentifier,          user.Id.ToString()),
            new(ClaimTypes.Name,                    user.UserName)
        };

        if (!string.IsNullOrEmpty(user.Email))
        {
            claims.Add(new(JwtRegisteredClaimNames.Email, user.Email));
            claims.Add(new(ClaimTypes.Email,              user.Email));
        }

        // No role claims are emitted: authorization is resolved from the database on every request
        // (see AuthenticationPreprocessor), so a permission change takes effect immediately rather
        // than lingering until the caller's token expires.

        var token = new JwtSecurityToken(
            issuer:             _issuer,
            audience:           _audience,
            claims:             claims,
            notBefore:          now,
            expires:            now.AddMinutes(_expirationMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <summary>
    /// Generates a cryptographically secure refresh token.
    /// </summary>
    public static string GenerateRefreshToken()
    {
        var randomNumber = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomNumber);
        return Convert.ToBase64String(randomNumber);
    }

    /// <summary>
    /// Computes a cryptographically secure SHA-256 hash of a refresh token to safely store in the database.
    /// Mitigates Database breach risk (Risk 1): even with a full database dump, attackers cannot
    /// recover the raw refresh token or forge session renewals.
    /// </summary>
    public static string HashRefreshToken(string rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return string.Empty;

        var bytes = Encoding.UTF8.GetBytes(rawRefreshToken);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash);
    }
}
