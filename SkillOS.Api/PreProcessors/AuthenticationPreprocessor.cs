using System.Net;
using System.Reflection;
using System.Security.Claims;
using System.Text;
using SkillOS.Domain.User;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Persistance.Interfaces;
using FastEndpoints;
using Microsoft.Extensions.Localization;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using Microsoft.AspNetCore.Localization;
using SkillOS.Persistance;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Enum;
using SkillOS.Api.Attributes;
using System.Globalization;
using Microsoft.Extensions.Caching.Memory;

namespace SkillOS.Api.PreProcessors;

public class AuthenticationPreprocessor : IGlobalPreProcessor
{
    private readonly AppConfiguration _configuration;
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<AuthenticationPreprocessor> _logger;
    private readonly IMemoryCache _cache;

    public AuthenticationPreprocessor(
        AppConfiguration configuration,
        IServiceProvider serviceProvider,
        ILogger<AuthenticationPreprocessor> logger,
        IMemoryCache cache)
    {
        _configuration   = configuration;
        _serviceProvider = serviceProvider;
        _logger          = logger;
        _cache           = cache;
    }

    /// <summary>
    /// Authenticates the caller, populates <see cref="UserContext"/> and enforces
    /// <see cref="SkillOSAccessAttribute"/>. Endpoints without an access attribute are anonymous.
    /// </summary>
    public async Task PreProcessAsync(IPreProcessorContext ctx, CancellationToken ct)
    {
        var endpoint = ctx.HttpContext.GetEndpoint();

        // FastEndpoints doesn't copy class attributes into the metadata, so read them by reflection.
        var endpointDef = endpoint?.Metadata.GetMetadata<EndpointDefinition>();
        var endpointType = endpointDef?.EndpointType;
        var authorizeAttrs = endpointType?.GetCustomAttributes<SkillOSAccessAttribute>(inherit: true).ToArray() ?? [];
        var authenticatedAttr = endpointType?.GetCustomAttribute<SkillOSAuthenticatedAttribute>(inherit: true);
        if (authorizeAttrs.Length == 0 && authenticatedAttr == null)
            return;

        var user = await ValidateAuthenticationAsync(ctx.HttpContext, ct);
        if (user == null)
        {
            await UnauthorizedResponse(ctx.HttpContext, "Authentication required");
            return;
        }

        await SetUserContextAndLocalizationAsync(ctx.HttpContext, user, ct);

        // [SkillOSAuthenticated] only needs a valid token. SkillOSAccess wins if both are present.
        if (authorizeAttrs.Length == 0)
            return;

        var isAuthorized = false;
        foreach (var attr in authorizeAttrs)
        {
            if (await CheckPermissionsAsync(ctx.HttpContext, user, attr.Permission, attr.Menu, ct))
            {
                isAuthorized = true;
                break;
            }
        }
        if (!isAuthorized)
        {
            await ForbiddenResponse(ctx.HttpContext, "Insufficient permissions");
            return;
        }
    }

    /// <summary>A user Denied override always wins; then a user Granted; then any role grant. No bypass.</summary>
    private async Task<bool> CheckPermissionsAsync(HttpContext httpContext, User user, PermissionType permission,
        MenuTypes menu, CancellationToken ct)
    {
        var cacheKey = $"auth:perm:{user.Id}:{(int)menu}:{(int)permission}";
        if (_cache.TryGetValue(cacheKey, out bool isPermitted))
        {
            return isPermitted;
        }

        using var scope = _serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var menuId = (int)menu;
        var userId = user.Id;

        // Several UserPermission rows per menu are possible; Denied wins across them.
        // OverWritePermissions is a jsonb column EF can't filter in SQL, so filter in memory (same as
        // GetMyPermissionsHandler).
        var overridesPerRow = await dbContext.UserPermissions
            .Where(up => up.UserId == userId
                && up.MenuId == menuId
                && !up.IsDeleted)
            .Select(up => up.OverWritePermissions)
            .ToListAsync(ct);

        var matchingPermissions = overridesPerRow
            .SelectMany(overrides => overrides)
            .Where(op => op.Permission == permission)
            .Select(op => op.IsGranted)
            .ToList();

        var userPermissionStatus = matchingPermissions.Contains(PermissionStatus.Denied)
            ? PermissionStatus.Denied
            : matchingPermissions.Contains(PermissionStatus.Granted)
                ? PermissionStatus.Granted
                : default;

        if (userPermissionStatus == PermissionStatus.Denied)
        {
            _cache.Set(cacheKey, false, TimeSpan.FromMinutes(2));
            return false;
        }

        if (userPermissionStatus == PermissionStatus.Granted)
        {
            _cache.Set(cacheKey, true, TimeSpan.FromMinutes(2));
            return true;
        }

        var hasRolePermission = await dbContext.RolePermissions
            .Where(rp => !rp.IsDeleted
                && rp.MenuId == menuId
                && rp.Permissions.Contains(permission)
                && dbContext.UserRoles.Any(ur =>
                    ur.UserId == userId
                    && ur.RoleId == rp.RoleId
                    && !ur.IsDeleted))
            .AnyAsync(ct);

        _cache.Set(cacheKey, hasRolePermission, TimeSpan.FromMinutes(2));
        return hasRolePermission;
    }

    /// <summary>Validates the bearer token and loads the active user; null means 401.</summary>
    private async Task<User?> ValidateAuthenticationAsync(HttpContext httpContext, CancellationToken ct)
    {
        var token = ExtractToken(httpContext);
        if (string.IsNullOrEmpty(token))
        {
            // Path only — the query string may carry tokens or PII.
            _logger.LogWarning("AUTH_FAIL: No Bearer token in Authorization header for {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path.Value);
            return null;
        }

        try
        {
            // The same bound object JwtTokenGenerator uses, so signing and validation keys can't diverge.
            var secretKey = _configuration.Jwt.SecretKey;
            var issuer = _configuration.Jwt.Issuer;
            var audience = _configuration.Jwt.Audience;

            _logger.LogDebug("AUTH: Validating token — Issuer={Issuer} Audience={Audience} KeyLength={KeyLength}",
                issuer, audience, secretKey.Length);

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var tokenHandler = new JwtSecurityTokenHandler();

            var validationParameters = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = key,
                ValidateIssuer = true,
                ValidIssuer = issuer,
                ValidateAudience = true,
                ValidAudience = audience,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero
            };

            ClaimsPrincipal principal;
            SecurityToken validatedToken;
            try
            {
                principal = tokenHandler.ValidateToken(token, validationParameters, out validatedToken);
            }
            catch (Exception)
            {
                // Don't log the exception: its message can include token fragments.
                _logger.LogWarning("AUTH_FAIL: Token validation failed");
                return null;
            }

            var userIdClaim = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !Guid.TryParse(userIdClaim, out var userId))
            {
                _logger.LogWarning("AUTH_FAIL: Token missing or invalid NameIdentifier claim. Claims present: {Claims}",
                    string.Join(", ", principal.Claims.Select(c => c.Type)));
                return null;
            }

            using var scope = _serviceProvider.CreateScope();
            var userRepository = scope.ServiceProvider.GetRequiredService<IUserRepository>();
            var user = await userRepository.GetByIdAsync(userId, ct);

            if (user == null)
            {
                _logger.LogWarning("AUTH_FAIL: User {UserId} not found in database", userId);
                return null;
            }

            if (!user.IsActive)
            {
                _logger.LogWarning("AUTH_FAIL: User {UserId} ({UserName}) is inactive", userId, user.UserName);
                return null;
            }

            if (user.TokensRevokedBefore.HasValue)
            {
                var revokedAt = user.TokensRevokedBefore.Value;
                var revokedAtTicks = revokedAt.ToUniversalTime().Ticks;

                var iatTicksClaim = principal.FindFirst("iat_ticks")?.Value;
                if (long.TryParse(iatTicksClaim, out var tokenTicks))
                {
                    if (tokenTicks <= revokedAtTicks)
                    {
                        _logger.LogWarning("AUTH_FAIL: Access token for user {UserId} was revoked at {RevokedAt} (token ticks: {TokenTicks} <= {RevokedTicks})",
                            userId, revokedAt, tokenTicks, revokedAtTicks);
                        return null;
                    }
                }
                else
                {
                    var iatMsClaim = principal.FindFirst("iat_ms")?.Value;
                    if (long.TryParse(iatMsClaim, out var tokenMs))
                    {
                        var revokedAtMs = new DateTimeOffset(revokedAt).ToUnixTimeMilliseconds();
                        if (tokenMs <= revokedAtMs)
                        {
                            _logger.LogWarning("AUTH_FAIL: Access token for user {UserId} was revoked at {RevokedAt} (token ms: {TokenMs} <= {RevokedMs})",
                                userId, revokedAt, tokenMs, revokedAtMs);
                            return null;
                        }
                    }
                    else
                    {
                        var tokenIssuedAt = validatedToken.ValidFrom;
                        if (tokenIssuedAt == DateTime.MinValue)
                        {
                            var iatClaim = principal.FindFirst(JwtRegisteredClaimNames.Iat)?.Value;
                            if (long.TryParse(iatClaim, out var unixSeconds))
                            {
                                tokenIssuedAt = DateTimeOffset.FromUnixTimeSeconds(unixSeconds).UtcDateTime;
                            }
                        }

                        if (tokenIssuedAt == DateTime.MinValue ||
                            new DateTimeOffset(tokenIssuedAt).ToUnixTimeSeconds() <= new DateTimeOffset(revokedAt).ToUnixTimeSeconds())
                        {
                            _logger.LogWarning("AUTH_FAIL: Access token for user {UserId} was revoked at {RevokedAt} (token issued: {IssuedAt})",
                                userId, revokedAt, tokenIssuedAt);
                            return null;
                        }
                    }
                }
            }

            return user;
        }
        catch (Exception ex)
        {
            // Path only — the query string may carry tokens or PII.
            _logger.LogError(ex, "AUTH_FAIL: Unexpected exception during authentication for {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path.Value);
            return null;
        }
    }

    private string? ExtractToken(HttpContext httpContext)
    {
        var authHeader = httpContext.Request.Headers["Authorization"].FirstOrDefault();
        if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return authHeader.Substring("Bearer ".Length).Trim();
        }

        return null;
    }

    /// <summary>Same ApiErrorResponse envelope as ResponseHandler. Build any new short-circuit response this way.</summary>
    private static async Task WriteErrorResponse(HttpContext httpContext, HttpStatusCode statusCode, string message, string errorCode)
    {
        httpContext.Response.StatusCode = (int)statusCode;
        httpContext.Response.ContentType = "application/json";

        var localizer = httpContext.RequestServices.GetRequiredService<IStringLocalizer>();

        var response = new ApiErrorResponse(statusCode, message, new List<SkillOSError>
        {
            new(errorCode, localizer[errorCode])
        });

        await httpContext.Response.WriteAsJsonAsync(response, httpContext.RequestAborted);
    }

    private Task UnauthorizedResponse(HttpContext httpContext, string message)
        => WriteErrorResponse(httpContext, HttpStatusCode.Unauthorized, message, ErrorCodes.User.Unauthorized);

    private Task ForbiddenResponse(HttpContext httpContext, string message)
        => WriteErrorResponse(httpContext, HttpStatusCode.Forbidden, message, ErrorCodes.User.Forbidden);

    /// <summary>
    /// Populates UserContext and the request culture. UserRole is read with query filters disabled so
    /// soft-delete can't hide it.
    /// </summary>
    private async Task SetUserContextAndLocalizationAsync(HttpContext httpContext, User user, CancellationToken ct)
    {
        var userContext = httpContext.RequestServices.GetRequiredService<UserContext>();

        userContext.Id           = user.Id;
        userContext.UserId       = user.Id;
        userContext.UserName     = user.UserName;
        userContext.UniversityId = user.UniversityId;
        userContext.IpAddress    = ResolveClientIpAddress(httpContext);

        var cacheKey = $"auth:user-role:{user.Id}";
        if (!_cache.TryGetValue(cacheKey, out string? cachedRole))
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext   = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            cachedRole = await dbContext.UserRoles
                .IgnoreQueryFilters()
                .Where(ur => ur.UserId == user.Id && !ur.IsDeleted && ur.IsActive)
                .Join(dbContext.Roles.IgnoreQueryFilters(),
                      ur => ur.RoleId, r => r.Id,
                      (_, r) => r.Name)
                .FirstOrDefaultAsync(ct);

            _cache.Set(cacheKey, cachedRole ?? string.Empty, TimeSpan.FromMinutes(2));
        }

        userContext.UserRole = string.IsNullOrEmpty(cachedRole) ? null : cachedRole;

        _logger.LogInformation("UserContext populated — UserId={UserId}", user.Id);

        var languageCode = user.LanguageCode ?? Domain.Common.LanguageCodes.English;
        var culture      = new CultureInfo(languageCode);

        httpContext.Features.Set<IRequestCultureFeature>(
            new RequestCultureFeature(new RequestCulture(culture), null));
    }

    /// <summary>
    /// Client IP: the first X-Forwarded-For hop behind a proxy, else the connection address. IPv4-mapped
    /// IPv6 is normalized to IPv4.
    /// </summary>
    private static string? ResolveClientIpAddress(HttpContext httpContext)
    {
        var forwardedFor = httpContext.Request.Headers["X-Forwarded-For"].ToString();
        if (!string.IsNullOrWhiteSpace(forwardedFor))
        {
            var first = forwardedFor.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                                    .FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(first) && System.Net.IPAddress.TryParse(first, out var parsed))
                return Normalize(parsed);
        }

        var remoteIp = httpContext.Connection.RemoteIpAddress;
        return remoteIp is null ? null : Normalize(remoteIp);

        static string Normalize(System.Net.IPAddress ip)
            => ip.IsIPv4MappedToIPv6 ? ip.MapToIPv4().ToString() : ip.ToString();
    }
}
