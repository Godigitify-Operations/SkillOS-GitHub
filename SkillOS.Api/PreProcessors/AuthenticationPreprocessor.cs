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

namespace SkillOS.Api.PreProcessors;

public class AuthenticationPreprocessor : IGlobalPreProcessor
{
    private readonly AppConfiguration _configuration;
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<AuthenticationPreprocessor> _logger;

    public AuthenticationPreprocessor(
        AppConfiguration configuration,
        IServiceProvider serviceProvider,
        ILogger<AuthenticationPreprocessor> logger)
    {
        _configuration   = configuration;
        _serviceProvider = serviceProvider;
        _logger          = logger;
    }

    /// <summary>
    /// Global FastEndpoints pre-processor that authenticates the caller (JWT bearer),
    /// populates <see cref="UserContext"/>, and enforces the
    /// <see cref="SkillOSAccessAttribute"/> permission/role check.
    ///
    /// Endpoints without access attributes are anonymous and bypass authentication checks.
    /// </summary>
    public async Task PreProcessAsync(IPreProcessorContext ctx, CancellationToken ct)
    {
        var endpoint = ctx.HttpContext.GetEndpoint();

        // FastEndpoints doesn't copy arbitrary class attributes into IEndpointMetadataCollection,
        // so we read the attribute via reflection from the EndpointDefinition's handler type.
        var endpointDef = endpoint?.Metadata.GetMetadata<EndpointDefinition>();
        var endpointType = endpointDef?.EndpointType;
        var authorizeAttr = endpointType?.GetCustomAttribute<SkillOSAccessAttribute>(inherit: true);
        var authenticatedAttr = endpointType?.GetCustomAttribute<SkillOSAuthenticatedAttribute>(inherit: true);
        // Anonymous endpoints bypass authentication and permission checks.
        if (authorizeAttr == null && authenticatedAttr == null)
            return;

        var user = await ValidateAuthenticationAsync(ctx.HttpContext, ct);
        if (user == null)
        {
            await UnauthorizedResponse(ctx.HttpContext, "Authentication required");
            return;
        }

        await SetUserContextAndLocalizationAsync(ctx.HttpContext, user, ct);

        // [SkillOSAuthenticated] only → a valid token is all that's required. UserContext is now
        // populated, which is what identity-scoped endpoints resolve the caller from.
        // SkillOSAccess takes precedence if both are somehow present.
        if (authorizeAttr == null)
            return;

        // Check authorization (permissions)
        var isAuthorized = await CheckPermissionsAsync(ctx.HttpContext, user,
            authorizeAttr.Permission, authorizeAttr.Menu, ct);
        if (!isAuthorized)
        {
            await ForbiddenResponse(ctx.HttpContext, "Insufficient permissions");
            return;
        }
    }

    /// <summary>
    /// Returns true if the user holds the required permission for the menu. There is no role-based
    /// bypass — access comes from an explicit user permission OR a role permission, and an explicit
    /// Denied user permission overrides any role grant.
    /// </summary>
    private async Task<bool> CheckPermissionsAsync(HttpContext httpContext, User user, PermissionType permission,
        MenuTypes menu, CancellationToken ct)
    {
        using var scope = _serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var menuId = (int)menu;
        var userId = user.Id;

        // Get user's explicit permission status (if any) in a single query.
        // A user may legitimately have multiple UserPermission rows for the same menu (e.g. one
        // per assigned role). For a given permission we look at every matching override and
        // collapse them with "Denied wins" — an explicit Denied anywhere overrides any Granted.
        // OverWritePermissions is mapped to a jsonb column (UserPermissionConfiguration), not a
        // related table, so its contents cannot be filtered in SQL — SelectMany/Where over it makes
        // EF throw "The LINQ expression could not be translated", which surfaced as a 400 SYS_002 on
        // EVERY [SkillOSAccess] endpoint. Read the column, then filter in memory; the row count is
        // bounded by the user's overrides for one menu. GetMyPermissionsHandler does the same.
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

        // If explicitly denied, return false immediately
        if (userPermissionStatus == PermissionStatus.Denied)
        {
            return false;
        }

        // If explicitly granted, return true
        if (userPermissionStatus == PermissionStatus.Granted)
        {
            return true;
        }

        // If no explicit user permission, check role permissions
        return await dbContext.RolePermissions
            .Where(rp => !rp.IsDeleted
                && rp.MenuId == menuId
                && rp.Permissions.Contains(permission)
                && dbContext.UserRoles.Any(ur =>
                    ur.UserId == userId
                    && ur.RoleId == rp.RoleId
                    && !ur.IsDeleted))
            .AnyAsync(ct);
    }

    /// <summary>
    /// Extracts and validates the JWT bearer token from the request, then loads the corresponding
    /// active <see cref="User"/> from the database. Returns null when the token is missing,
    /// invalid, expired, or when the resolved user does not exist or is inactive — the caller
    /// is expected to translate that into a 401 response.
    /// </summary>
    private async Task<User?> ValidateAuthenticationAsync(HttpContext httpContext, CancellationToken ct)
    {
        var token = ExtractToken(httpContext);
        if (string.IsNullOrEmpty(token))
        {
            // Path only — never include QueryString (may carry tokens or PII)
            _logger.LogWarning("AUTH_FAIL: No Bearer token in Authorization header for {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path.Value);
            return null;
        }

        try
        {
            // The same bound object JwtTokenGenerator was initialized from, so the key that signs a
            // token and the key that validates it here cannot come apart.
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
                // Avoid logging exception details — the message can include token fragments
                // or other sensitive validation context.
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

            // Get user from database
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
            // Path only — never include QueryString (may carry tokens or PII)
            _logger.LogError(ex, "AUTH_FAIL: Unexpected exception during authentication for {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path.Value);
            return null;
        }
    }

    private string? ExtractToken(HttpContext httpContext)
    {
        // Try to get token from Authorization header
        var authHeader = httpContext.Request.Headers["Authorization"].FirstOrDefault();
        if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return authHeader.Substring("Bearer ".Length).Trim();
        }

        return null;
    }

    /// <summary>
    /// Writes the SAME <see cref="ApiErrorResponse"/> envelope that <c>ResponseHandler</c>
    /// produces. This used to be an anonymous <c>{ success, message, errors }</c> object, which meant
    /// clients had to recognise a second error shape that appeared nowhere in the Swagger document.
    /// If you add another short-circuit response here, build it the same way.
    /// </summary>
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
    /// Populates the request-scoped <see cref="UserContext"/> (Id, UserId, UserName, UserRole, IpAddress)
    /// and sets the request culture from the user's preferred language. UserRole is resolved with global
    /// EF Core query filters disabled so the soft-delete filter cannot hide the row.
    /// </summary>
    private async Task SetUserContextAndLocalizationAsync(HttpContext httpContext, User user, CancellationToken ct)
    {
        var userContext = httpContext.RequestServices.GetRequiredService<UserContext>();

        userContext.Id        = user.Id;
        userContext.UserId    = user.Id;
        userContext.UserName  = user.UserName;
        userContext.IpAddress = ResolveClientIpAddress(httpContext);

        using var scope = _serviceProvider.CreateScope();
        var dbContext   = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        userContext.UserRole = await dbContext.UserRoles
            .IgnoreQueryFilters()
            .Where(ur => ur.UserId == user.Id && !ur.IsDeleted && ur.IsActive)
            .Join(dbContext.Roles.IgnoreQueryFilters(),
                  ur => ur.RoleId, r => r.Id,
                  (_, r) => r.Name)
            .FirstOrDefaultAsync(ct);

        _logger.LogInformation("UserContext populated — UserId={UserId}", user.Id);

        var languageCode = user.LanguageCode ?? Domain.Common.LanguageCodes.English;
        var culture      = new CultureInfo(languageCode);

        httpContext.Features.Set<IRequestCultureFeature>(
            new RequestCultureFeature(new RequestCulture(culture), null));
    }

    /// <summary>
    /// Resolves the originating client IP. Behind Docker / a reverse proxy,
    /// <see cref="ConnectionInfo.RemoteIpAddress"/> is the proxy hop (e.g. ::ffff:172.18.0.2),
    /// so the first entry of X-Forwarded-For is preferred when present. IPv4-mapped IPv6
    /// addresses are normalised back to plain IPv4.
    /// </summary>
    private static string? ResolveClientIpAddress(HttpContext httpContext)
    {
        var forwardedFor = httpContext.Request.Headers["X-Forwarded-For"].ToString();
        if (!string.IsNullOrWhiteSpace(forwardedFor))
        {
            // Header may be a comma-separated chain "client, proxy1, proxy2" — take the first hop.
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
