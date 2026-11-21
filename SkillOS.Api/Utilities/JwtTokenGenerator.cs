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
    // Set once at Initialize(), from the same object AddJwtBearer validates with.
    private static string _secretKey        = string.Empty;
    private static string _issuer           = string.Empty;
    private static string _audience         = string.Empty;
    private static int    _expirationMinutes = 60;

    /// <summary>First 8 characters and length only — for the startup key check.</summary>
    public static string KeyPreview => _secretKey.Length >= 8
        ? $"{_secretKey[..8]}... ({_secretKey.Length} chars)"
        : "(key not initialized — call JwtTokenGenerator.Initialize() at startup)";

    /// <summary>Call once at startup, before the first login.</summary>
    public static void Initialize(AppConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        _secretKey = configuration.Jwt.SecretKey;
        _issuer = configuration.Jwt.Issuer;
        _audience = configuration.Jwt.Audience;
        _expirationMinutes = configuration.Jwt.TokenExpirationMinutes;
    }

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

        // No role claims: permissions are resolved from the database per request, so changes apply immediately.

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

    public static string GenerateRefreshToken()
    {
        var randomNumber = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomNumber);
        return Convert.ToBase64String(randomNumber);
    }

    /// <summary>SHA-256 of the refresh token; only the hash is stored.</summary>
    public static string HashRefreshToken(string rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return string.Empty;

        var bytes = Encoding.UTF8.GetBytes(rawRefreshToken);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash);
    }
}
