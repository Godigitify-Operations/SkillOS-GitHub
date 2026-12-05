using SkillOS.Services.ExternalAuth;
using Microsoft.Extensions.Configuration;

namespace SkillOS.Services.Configuration;

/// <summary>
/// Every setting, bound once at startup with defaults declared beside each property. Inject it;
/// <see cref="Current"/> is only for static helpers and the Serilog bootstrap. In a JSON file nest
/// keys with <c>:</c> — <c>__</c> is the environment-variable spelling only.
/// </summary>
public sealed class AppConfiguration
{
    private static AppConfiguration? _current;

    /// <summary>Throws if read before <see cref="Initialize"/> has run.</summary>
    public static AppConfiguration Current =>
        _current ?? throw new InvalidOperationException(
            "AppConfiguration has not been initialized. Call AppConfiguration.Initialize(builder.Configuration) "
            + "before anything reads configuration.");

    public ConnectionStringOptions ConnectionStrings { get; init; } = new();

    public JwtOptions Jwt { get; init; } = new();

    public GoogleAuthSettings Google { get; init; } = new();

    public GitHubAuthSettings GitHub { get; init; } = new();

    public VerificationOptions Verification { get; init; } = new();

    public EmailOptions Email { get; init; } = new();

    public StorageOptions Storage { get; init; } = new();

    public HangfireOptions Hangfire { get; init; } = new();

    public CorsOptions Cors { get; init; } = new();

    public ObservabilityOptions Observability { get; init; } = new();

    public AdminSeedOptions AdminSeed { get; init; } = new();

    /// <summary>Public site origin without trailing slash, for absolute links in emails.</summary>
    public string? SiteUrl { get; init; }

    /// <summary>Binds every section and publishes <see cref="Current"/>. Call first thing in Program.cs.</summary>
    public static AppConfiguration Initialize(IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        var settings = new AppConfiguration
        {
            SiteUrl = (configuration["SiteUrl"] ?? configuration["App:SiteUrl"])?.TrimEnd('/'),

            // Bind onto defaulted instances: Get<T>() returns null for a missing section.
            ConnectionStrings = Bind<ConnectionStringOptions>(configuration, "ConnectionStrings"),
            Jwt = Bind<JwtOptions>(configuration, "JwtSettings"),
            Google = Bind<GoogleAuthSettings>(configuration, "Authentication:Google"),
            GitHub = Bind<GitHubAuthSettings>(configuration, "Authentication:GitHub"),
            Verification = Bind<VerificationOptions>(configuration, "Verification"),
            Email = BindEmailOptions(configuration),
            Storage = Bind<StorageOptions>(configuration, "Storage"),
            Hangfire = Bind<HangfireOptions>(configuration, "Hangfire"),
            Cors = Bind<CorsOptions>(configuration, "Cors"),
            AdminSeed = Bind<AdminSeedOptions>(configuration, "AdminSeed"),

            // Root keys, not a section.
            Observability = new ObservabilityOptions
            {
                Environment = configuration["ASPNETCORE_ENVIRONMENT"] ?? "Production",
                MinimumLevel = configuration["LoggingLevel"] ?? "Information",
                ApplicationInsightsConnectionString = configuration["APPLICATIONINSIGHTS_CONNECTION_STRING"],
            },
        };

        _current = settings;
        return settings;
    }

    private static T Bind<T>(IConfiguration configuration, string section) where T : new()
    {
        var value = new T();
        configuration.GetSection(section).Bind(value);
        return value;
    }

    private static EmailOptions BindEmailOptions(IConfiguration configuration)
    {
        var options = Bind<EmailOptions>(configuration, "Email");

        options.ConnectionString ??= configuration["AZURE_COMMUNICATION_SERVICES_CONNECTION_STRING"]
                                  ?? configuration["Email__ConnectionString"];

        options.FromAddress ??= configuration["AZURE_EMAIL_SENDER_ADDRESS"]
                             ?? configuration["Email__FromAddress"];

        var mailFrom = configuration["MAIL_FROM"];
        if (!string.IsNullOrWhiteSpace(mailFrom))
        {
            var match = System.Text.RegularExpressions.Regex.Match(mailFrom, @"^(?:""?([^""<]+)""?\s*)?(?:<([^>]+)>)?$");
            if (match.Success)
            {
                var name = match.Groups[1].Value.Trim();
                var addr = match.Groups[2].Value.Trim();
                if (!string.IsNullOrWhiteSpace(addr))
                {
                    if (!string.IsNullOrWhiteSpace(name) && string.IsNullOrWhiteSpace(options.FromName))
                    {
                        options.FromName = name;
                    }
                    if (string.IsNullOrWhiteSpace(options.FromAddress))
                    {
                        options.FromAddress = addr;
                    }
                }
                else if (!string.IsNullOrWhiteSpace(name))
                {
                    if (name.Contains('@'))
                    {
                        if (string.IsNullOrWhiteSpace(options.FromAddress))
                        {
                            options.FromAddress = name;
                        }
                    }
                    else
                    {
                        if (string.IsNullOrWhiteSpace(options.FromName))
                        {
                            options.FromName = name;
                        }
                    }
                }
            }
        }

        if (bool.TryParse(configuration["MAIL_DEV_MODE"], out var devMode))
        {
            options.DevMode = devMode;
        }

        return options;
    }

    /// <summary>
    /// Fails startup when the connection string or signing key is missing — the only two settings
    /// with no working default. All problems are reported together.
    /// </summary>
    public void Validate()
    {
        var missing = new List<string>();

        if (string.IsNullOrWhiteSpace(ConnectionStrings.DefaultConnection))
        {
            missing.Add("ConnectionStrings:DefaultConnection");
        }

        if (string.IsNullOrWhiteSpace(Jwt.SecretKey))
        {
            missing.Add("JwtSettings:SecretKey");
        }

        if (missing.Count > 0)
        {
            throw new InvalidOperationException(
                $"Required configuration is missing: {string.Join(", ", missing)}. "
                + "Set it in user secrets (dotnet user-secrets set \"<key>\" \"<value>\" --project SkillOS.Api), "
                + "or as an environment variable with ':' written as '__'.");
        }
    }
}

public sealed class ConnectionStringOptions
{
    /// <summary>Npgsql connection string; Hangfire storage uses it too.</summary>
    public string? DefaultConnection { get; set; }
}

/// <summary>Read by both the token signer and the validator, so they can't disagree.</summary>
public sealed class JwtOptions
{
    /// <summary>
    /// HMAC-SHA256 key, at least 32 bytes. GoogleOAuthState derives its state-signing key from it, so
    /// rotating it also invalidates Google sign-ins in flight.
    /// </summary>
    public string SecretKey { get; set; } = string.Empty;

    public string Issuer { get; set; } = "SkillOS.Api";

    public string Audience { get; set; } = "SkillOS.Client";

    public int TokenExpirationMinutes { get; set; } = 60;

    /// <summary>Rotated on every use, so this is a ceiling.</summary>
    public int RefreshTokenExpirationInHours { get; set; } = 168;
}

/// <summary>Registration limits. Defaults live here so a missing section is still safe.</summary>
public sealed class VerificationOptions
{
    public int CodeExpiryMinutes { get; set; } = 10;

    /// <summary>Proof-of-address lifetime after the code is entered, long enough to finish the form.</summary>
    public int VerifiedTokenMinutes { get; set; } = 30;

    /// <summary>Wrong guesses per code — this cap is what makes six digits safe.</summary>
    public int MaxAttempts { get; set; } = 5;

    public int ResendCooldownSeconds { get; set; } = 60;

    /// <summary>Sends per address per hour; the cooldown alone is trivial to wait out in a loop.</summary>
    public int MaxSendsPerHour { get; set; } = 5;

    /// <summary>
    /// Must stay false until SmsChannel has an operator client — with no SMS provider, turning it on
    /// makes registration impossible.
    /// </summary>
    public bool RequirePhoneVerification { get; set; }
}

/// <summary>ACS email. Set both values or neither, or every send is rejected.</summary>
public sealed class EmailOptions
{
    /// <summary>Contains an access key: user secrets or environment only.</summary>
    public string? ConnectionString { get; set; }

    /// <summary>Must be on a domain verified in the ACS resource.</summary>
    public string? FromAddress { get; set; }

    /// <summary>Unused: ACS takes the display name from the verified sender, not the SDK call.</summary>
    public string? FromName { get; set; }

    /// <summary>Public base URL for email brand assets (e.g. logos), configured via Email:BrandAssetsUrl.</summary>
    public string? BrandAssetsUrl { get; set; }

    public bool DevMode { get; set; } = false;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ConnectionString) && !string.IsNullOrWhiteSpace(FromAddress);
}

/// <summary>Azure Blob Storage, authenticated with the account's shared key.</summary>
public sealed class StorageOptions
{
    /// <summary>Contains an access key: user secrets or environment only.</summary>
    public string? ConnectionString { get; set; }

    public string PublicContainer { get; set; } = "public-assets";

    public string PrivateContainer { get; set; } = "private-documents";

    /// <summary>Upload SAS lifetime. Short: it is one PUT to one blob.</summary>
    public int UploadSasTtlMinutes { get; set; } = 15;

    public int DownloadSasTtlMinutes { get; set; } = 15;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(ConnectionString);
}

public sealed class HangfireOptions
{
    /// <summary>Guards /hangfire, which exposes job payloads and re-runs.</summary>
    public string? DashboardToken { get; set; }
}

public sealed class CorsOptions
{
    /// <summary>
    /// Origins allowed to call the API from a browser. skillos-web must be listed: its pages call the
    /// API directly. Empty by default. Server-side calls send no Origin and are unaffected.
    /// </summary>
    public string[] AllowedOrigins { get; set; } = [];
}

/// <summary>Read by the Serilog bootstrap, before the container exists.</summary>
public sealed class ObservabilityOptions
{
    /// <summary>Defaults to Production so an unset environment never enables dev conveniences.</summary>
    public string Environment { get; init; } = "Production";

    public string MinimumLevel { get; init; } = "Information";

    public string? ApplicationInsightsConnectionString { get; init; }

    public bool IsDevelopment =>
        string.Equals(Environment, "Development", StringComparison.OrdinalIgnoreCase);
}

/// <summary>Optional admin password override for the initial seed.</summary>
public sealed class AdminSeedOptions
{
    public string? InitialPassword { get; init; }
}
