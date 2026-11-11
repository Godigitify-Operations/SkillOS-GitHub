using SkillOS.Services.ExternalAuth;
using Microsoft.Extensions.Configuration;

namespace SkillOS.Services.Configuration;

/// <summary>
/// Every setting this system reads, in one strongly typed object, bound once at startup.
///
/// ## Why this exists
///
/// Before it, configuration was read wherever it was needed: seven handlers each held an
/// <c>IConfiguration</c> and re-parsed <c>JwtSettings:TokenExpirationMinutes</c> per request, two
/// static helpers resolved the signing key independently, and a mistyped key produced a default
/// rather than a failure. A magic string is a name with no compiler behind it — the only thing that
/// tells you it is wrong is the behaviour it silently changes.
///
/// So: one binding, at startup, against names written once. Rename a property and every caller
/// breaks at compile time; misspell a key in <c>appsettings.json</c> and the value falls back to the
/// default declared beside it, in code, where somebody reviewing the change can see it.
///
/// ## Where the values come from
///
/// Whatever <c>IConfiguration</c> was built from, which for the API is, in ascending precedence:
/// <c>appsettings.json</c> → <c>appsettings.{Environment}.json</c> → <c>secrets.json</c> → user
/// secrets → environment variables → command line. Nothing here needs to know that; it binds the
/// merged result. Environment variables therefore win everywhere, which is what a container
/// deployment needs, and they spell nesting with a double underscore — <c>JwtSettings__SecretKey</c>
/// — because <c>:</c> is not legal in an environment variable name on every platform.
///
/// **That escape is for environment variables only.** In a JSON file the key is taken verbatim, so
/// <c>"Authentication__Google__ClientId"</c> in <c>secrets.json</c> is one flat key that nothing
/// binds, not three levels of nesting. Use <c>:</c> there.
///
/// ## Static and injected, deliberately both
///
/// <see cref="Current"/> exists for the handful of call sites that cannot be given anything —
/// static helpers like <c>JwtTokenGenerator</c> and <c>GoogleOAuthState</c>, and the Serilog setup
/// that runs before the container exists. Everything else takes it as a constructor parameter,
/// because a dependency that is visible in a signature is one a test can replace and a reader can
/// count. Prefer injection; reach for <see cref="Current"/> only when there is no constructor to
/// put it in.
/// </summary>
public sealed class AppConfiguration
{
    private static AppConfiguration? _current;

    /// <summary>
    /// The instance built by <see cref="Initialize"/>. Throws rather than returning null if it is
    /// read before startup has bound it — an empty configuration silently producing defaults is the
    /// exact failure this class was written to remove.
    /// </summary>
    public static AppConfiguration Current =>
        _current ?? throw new InvalidOperationException(
            "AppConfiguration has not been initialized. Call AppConfiguration.Initialize(builder.Configuration) "
            + "before anything reads configuration.");

    public ConnectionStringOptions ConnectionStrings { get; init; } = new();

    public JwtOptions Jwt { get; init; } = new();

    public GoogleAuthSettings Google { get; init; } = new();

    public VerificationOptions Verification { get; init; } = new();

    public EmailOptions Email { get; init; } = new();

    public StorageOptions Storage { get; init; } = new();

    public HangfireOptions Hangfire { get; init; } = new();

    public CorsOptions Cors { get; init; } = new();

    public ObservabilityOptions Observability { get; init; } = new();

    public AdminSeedOptions AdminSeed { get; init; } = new();

    /// <summary>
    /// The public website origin (e.g. "https://techlearns.com"), without trailing slash.
    /// Used for generating absolute links in outbound emails and notifications.
    /// </summary>
    public string? SiteUrl { get; init; }

    /// <summary>
    /// Binds every section and publishes the result as <see cref="Current"/>.
    ///
    /// Call it once, as early in <c>Program.cs</c> as possible — before Serilog, before the DbContext
    /// and before anything is registered — then register the returned instance as a singleton so it
    /// can be injected. Calling it twice replaces the instance rather than throwing, because the
    /// tests build one per case and a startup that ran once cannot tell the difference.
    /// </summary>
    public static AppConfiguration Initialize(IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        var settings = new AppConfiguration
        {
            SiteUrl = (configuration["SiteUrl"] ?? configuration["App:SiteUrl"])?.TrimEnd('/'),

            // Bind onto instances whose property initializers ARE the defaults, rather than
            // Get<T>() — which returns null for a section that does not exist, the normal state of
            // a fresh checkout. Binding leaves every value configuration does not mention.
            ConnectionStrings = Bind<ConnectionStringOptions>(configuration, "ConnectionStrings"),
            Jwt = Bind<JwtOptions>(configuration, "JwtSettings"),
            Google = Bind<GoogleAuthSettings>(configuration, "Authentication:Google"),
            Verification = Bind<VerificationOptions>(configuration, "Verification"),
            Email = BindEmailOptions(configuration),
            Storage = Bind<StorageOptions>(configuration, "Storage"),
            Hangfire = Bind<HangfireOptions>(configuration, "Hangfire"),
            Cors = Bind<CorsOptions>(configuration, "Cors"),
            AdminSeed = Bind<AdminSeedOptions>(configuration, "AdminSeed"),

            // Not a section — these three are root keys, two of them set by the hosting platform
            // rather than by us.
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
    /// Refuses to start when something the process cannot run without is missing.
    ///
    /// Only two values qualify, and both are fatal rather than degrading: with no connection string
    /// nothing works at all, and with no signing key every token this API issues would be signed
    /// with something, verified against something else, or not issued at all. Everything else has a
    /// working default or a documented disabled state — an unconfigured Google client answers
    /// EXT_001, an unconfigured mail sender reports the channel as skipped — and turning those into
    /// startup failures would stop a fresh clone from running, which is the opposite of useful.
    ///
    /// Collected and reported together, because finding the second missing value only after fixing
    /// the first is two restarts for one problem.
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
    /// <summary>The Npgsql connection string. Also what Hangfire's PostgreSQL storage runs on.</summary>
    public string? DefaultConnection { get; set; }
}

/// <summary>
/// Token issuance and validation. One object read by both halves, which is the point: the signer and
/// the validator disagreeing about the key is a bug that presents as "everyone is logged out".
/// </summary>
public sealed class JwtOptions
{
    /// <summary>
    /// The HMAC-SHA256 signing key. No default — see <see cref="AppConfiguration.Validate"/>.
    ///
    /// It has a second job: <c>GoogleOAuthState</c> derives the key that signs the OAuth state
    /// parameter from it, through one HMAC with a fixed label. Rotating this invalidates every
    /// issued token and any Google sign-in begun in the last fifteen minutes.
    ///
    /// HMAC-SHA256 wants at least 32 bytes. A shorter one is accepted here and fails later, inside
    /// the token handler, with a message about key size that does not name this setting.
    /// </summary>
    public string SecretKey { get; set; } = string.Empty;

    public string Issuer { get; set; } = "SkillOS.Api";

    public string Audience { get; set; } = "SkillOS.Client";

    /// <summary>Access token lifetime. Short, because the refresh token is what carries a session.</summary>
    public int TokenExpirationMinutes { get; set; } = 60;

    /// <summary>Refresh token lifetime — 7 days. Rotated on every use, so this is a ceiling.</summary>
    public int RefreshTokenExpirationInHours { get; set; } = 168;
}

/// <summary>
/// The numbers that decide how forgiving registration is.
///
/// Every default is set here rather than in appsettings — a missing section has to produce a
/// working, safe system, because the first thing anyone does with this repo is run it without one.
/// </summary>
public sealed class VerificationOptions
{
    /// <summary>
    /// How long an unverified code lives. Short: a live code sitting in a mailbox is the thing
    /// worth stealing, and ten minutes is long enough to switch apps and type six digits.
    /// </summary>
    public int CodeExpiryMinutes { get; set; } = 10;

    /// <summary>
    /// How long proof-of-address lasts once the code has been entered. Much longer than the code,
    /// because the user still has to finish a five-field form — and being sent back to re-verify
    /// because they went to find their password manager is how a signup gets abandoned.
    /// </summary>
    public int VerifiedTokenMinutes { get; set; } = 30;

    /// <summary>
    /// Wrong guesses allowed against one code. This, not the length, is what makes six digits safe:
    /// a million possibilities falls to a few hundred requests without it.
    /// </summary>
    public int MaxAttempts { get; set; } = 5;

    /// <summary>Minimum gap between sends to one address. Stops a held-down Resend button.</summary>
    public int ResendCooldownSeconds { get; set; } = 60;

    /// <summary>
    /// Codes one address may be sent in an hour. The other half of the rate limit, and the half
    /// that matters for cost: waiting out the cooldown in a loop is trivial to automate, and every
    /// send is a message somebody did not ask for and a charge on the ACS bill.
    /// </summary>
    public int MaxSendsPerHour { get; set; } = 5;

    /// <summary>
    /// Whether a verified phone number is required to create an account.
    ///
    /// **False by default, and that is not a preference.** There is no SMS provider configured
    /// (<c>SmsChannel.IsEnabled</c> is hard false), so no phone code can ever be delivered — with
    /// this on, registration is impossible rather than merely stricter. Turn it on in the same
    /// change that gives SmsChannel an operator client.
    /// </summary>
    public bool RequirePhoneVerification { get; set; }
}

/// <summary>
/// Azure Communication Services Email. Both values or neither: a resource to send through AND a
/// verified address to send from. One without the other is a channel that reports itself ready and
/// then has every send rejected.
/// </summary>
public sealed class EmailOptions
{
    /// <summary>Carries an access key — user secrets or an environment variable, never appsettings.</summary>
    public string? ConnectionString { get; set; }

    /// <summary>Must belong to a domain verified in the ACS resource; ACS rejects anything else outright.</summary>
    public string? FromAddress { get; set; }

    /// <summary>
    /// Configured but deliberately unused: ACS takes the sender's display name from the sender
    /// username on the verified domain, not from the SDK call. It stays here because this is the
    /// obvious place to look for the name, and this sentence is the answer.
    /// </summary>
    public string? FromName { get; set; }

    /// <summary>
    /// When true, enables mock/log transport in development. When false (default), live emails are sent via ACS.
    /// </summary>
    public bool DevMode { get; set; } = false;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ConnectionString) && !string.IsNullOrWhiteSpace(FromAddress);
}

/// <summary>
/// Azure Blob Storage. One connection string, like <see cref="EmailOptions"/> — signed with the
/// storage account's shared key, not a heavier user-delegation/Azure-AD SAS, because nothing else
/// in this deployment authenticates to Azure that way.
/// </summary>
public sealed class StorageOptions
{
    /// <summary>Carries an access key — user secrets or an environment variable, never appsettings.</summary>
    public string? ConnectionString { get; set; }

    /// <summary>Default public container for handlers that persist public files.</summary>
    public string PublicContainer { get; set; } = "public-assets";

    /// <summary>Default private container for handlers such as the future document vault.</summary>
    public string PrivateContainer { get; set; } = "private-documents";

    /// <summary>
    /// How long an upload SAS is valid. Short: it is single-purpose (one PUT to one blob key) and a
    /// live one sitting in browser memory is the thing worth limiting, the same reasoning as
    /// <see cref="VerificationOptions.CodeExpiryMinutes"/>.
    /// </summary>
    public int UploadSasTtlMinutes { get; set; } = 15;

    /// <summary>How long a minted read SAS is valid before the caller has to ask for a fresh one.</summary>
    public int DownloadSasTtlMinutes { get; set; } = 15;

    /// <summary>Whether a handler can use blob storage in this deployment.</summary>
    public bool IsConfigured => !string.IsNullOrWhiteSpace(ConnectionString);
}

public sealed class HangfireOptions
{
    /// <summary>
    /// Any opaque string. Guards the dashboard at <c>/hangfire</c>, which exposes job payloads and
    /// the ability to re-run them.
    /// </summary>
    public string? DashboardToken { get; set; }
}

public sealed class CorsOptions
{
    /// <summary>
    /// Browser origins allowed to call this API directly. <b>skillos-web is one of them</b>: its
    /// client-side code holds a short-lived access token and calls this API from the page, so the
    /// site's own origin must be listed or every authenticated screen fails.
    /// <para>
    /// Empty by default all the same — an unconfigured deployment should allow nobody rather than
    /// guess. Server-to-server calls (Next.js Server Components, the auth route handlers) send no
    /// <c>Origin</c> header and are not subject to CORS, so they keep working either way, which is
    /// exactly what makes a missing origin here look like a browser-only bug.
    /// </para>
    /// </summary>
    public string[] AllowedOrigins { get; set; } = [];
}

/// <summary>
/// Logging and telemetry. Read by the Serilog bootstrap, which runs before the container exists —
/// the one place <see cref="AppConfiguration.Current"/> is genuinely the only option.
/// </summary>
public sealed class ObservabilityOptions
{
    /// <summary>
    /// <c>ASPNETCORE_ENVIRONMENT</c>. Defaults to Production: an unset environment must not be the
    /// one that turns development conveniences on.
    /// </summary>
    public string Environment { get; init; } = "Production";

    /// <summary>Serilog minimum level — Verbose, Debug, Information, Warning, Error, Fatal.</summary>
    public string MinimumLevel { get; init; } = "Information";

    /// <summary>Set by Azure when Application Insights is attached; absent locally, and that is fine.</summary>
    public string? ApplicationInsightsConnectionString { get; init; }

    public bool IsDevelopment =>
        string.Equals(Environment, "Development", StringComparison.OrdinalIgnoreCase);
}

/// <summary>
/// Deployment secret configuration for bootstrapping the administrator account.
/// Overrides the initial seed password when provided; rotation is required before access.
/// </summary>
public sealed class AdminSeedOptions
{
    public string? InitialPassword { get; init; }
}
