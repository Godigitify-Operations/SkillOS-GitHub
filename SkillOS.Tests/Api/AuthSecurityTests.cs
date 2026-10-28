using System;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using SkillOS.Api.Utilities;
using Xunit;

namespace SkillOS.Tests.Api;

public class AuthSecurityTests
{
    [Fact]
    public void HashRefreshToken_ProducesDeterministicSha256HexString()
    {
        var rawToken = "sample_cryptographic_refresh_token_1234567890";
        var expectedHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken)));

        var hash1 = JwtTokenGenerator.HashRefreshToken(rawToken);
        var hash2 = JwtTokenGenerator.HashRefreshToken(rawToken);

        Assert.Equal(expectedHash, hash1);
        Assert.Equal(hash1, hash2);
        Assert.NotEqual(rawToken, hash1);
        Assert.Equal(64, hash1.Length); // 256 bits = 32 bytes = 64 hex characters
    }

    [Fact]
    public void HashRefreshToken_HandlesEmptyOrWhitespaceGracefully()
    {
        Assert.Equal(string.Empty, JwtTokenGenerator.HashRefreshToken(""));
        Assert.Equal(string.Empty, JwtTokenGenerator.HashRefreshToken("   "));
        Assert.Equal(string.Empty, JwtTokenGenerator.HashRefreshToken(null!));
    }

    [Fact]
    public void HashRefreshToken_DistinctTokensProduceDistinctHashes()
    {
        var token1 = JwtTokenGenerator.GenerateRefreshToken();
        var token2 = JwtTokenGenerator.GenerateRefreshToken();

        var hash1 = JwtTokenGenerator.HashRefreshToken(token1);
        var hash2 = JwtTokenGenerator.HashRefreshToken(token2);

        Assert.NotEqual(token1, token2);
        Assert.NotEqual(hash1, hash2);
    }

    [Fact]
    public void AuthCookieHelper_AppendsHttpOnlyNoneSecureCookieWithPath()
    {
        var httpContext = new DefaultHttpContext();
        var rawToken = "sample_raw_token_xyz_98765";
        var expiresAt = DateTime.UtcNow.AddDays(7);

        AuthCookieHelper.AppendRefreshTokenCookie(httpContext, rawToken, expiresAt);

        var setCookieHeader = httpContext.Response.Headers.SetCookie.ToString();
        Assert.Contains(AuthCookieHelper.RefreshTokenCookieName, setCookieHeader);
        Assert.Contains(rawToken, setCookieHeader);
        Assert.Contains("httponly", setCookieHeader, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api", setCookieHeader, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=none", setCookieHeader, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("secure", setCookieHeader, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void AuthCookieHelper_ClearRefreshTokenCookie_SetsExpiredDate()
    {
        var httpContext = new DefaultHttpContext();

        AuthCookieHelper.ClearRefreshTokenCookie(httpContext);

        var setCookieHeader = httpContext.Response.Headers.SetCookie.ToString();
        Assert.Contains(AuthCookieHelper.RefreshTokenCookieName, setCookieHeader);
        Assert.Contains("expires=", setCookieHeader, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api", setCookieHeader, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("httponly", setCookieHeader, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void GenerateToken_PopulatesValidFromAndNotBeforeClaims()
    {
        var config = SkillOS.Services.Configuration.AppConfiguration.Initialize(new Microsoft.Extensions.Configuration.ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:SecretKey"] = "ThisIsASecretKeyForTestingJwtTokenGenerator123456!",
                ["JwtSettings:Issuer"] = "SkillOSTestIssuer",
                ["JwtSettings:Audience"] = "SkillOSTestAudience",
                ["JwtSettings:TokenExpirationMinutes"] = "60"
            })
            .Build());

        JwtTokenGenerator.Initialize(config);

        var user = new SkillOS.Domain.User.User
        {
            Id = Guid.NewGuid(),
            UserName = "testuser",
            Email = "test@example.com"
        };

        var beforeGeneration = DateTime.UtcNow.AddSeconds(-2);
        var tokenString = JwtTokenGenerator.GenerateToken(user);
        var afterGeneration = DateTime.UtcNow.AddSeconds(2);

        var handler = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(tokenString);

        Assert.NotEqual(DateTime.MinValue, jwt.ValidFrom);
        Assert.True(jwt.ValidFrom >= beforeGeneration && jwt.ValidFrom <= afterGeneration,
            $"Expected ValidFrom ({jwt.ValidFrom}) to be between {beforeGeneration} and {afterGeneration}");
    }
}

