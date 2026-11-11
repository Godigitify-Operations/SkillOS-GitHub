using SkillOS.Domain.Enum;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using SkillOS.Services.Verification.Implementations;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace SkillOS.Tests.Services;

/// <summary>
/// The delivery half of registration, pinned with no provider and no database.
///
/// The behaviour worth protecting is the three-way answer: delivered, failed, and
/// channel-unavailable. Collapsing the last two — which is what a plain bool return would force —
/// means the API cannot tell a user "we can't text you yet" apart from "something broke, try
/// again", and the second message sends them into a retry loop that can never succeed.
/// </summary>
public class VerificationCodeSenderTests
{
    private const string RenderedBody = "Your code is 482913";

    /// <summary>Production unless a test says otherwise — the log transport is Development-only.</summary>
    private static VerificationCodeSender Sender(
        FakeEmailSender email,
        FakeTemplateService? templates = null,
        string? environment = null,
        AppConfiguration? configuration = null) =>
        new(templates ?? new FakeTemplateService(),
            email,
            new FakeHostEnvironment { EnvironmentName = environment ?? Environments.Production },
            NullLogger<VerificationCodeSender>.Instance,
            configuration ?? new AppConfiguration());

    [Fact]
    public void Phone_is_never_available()
    {
        // Follows SmsChannel.IsEnabled, which is hard false rather than a config lookup. A setting
        // that could turn this on would be a way to promise a channel that then fails every send —
        // and registration would gate on a code nobody can receive.
        Assert.False(Sender(new FakeEmailSender { IsConfigured = true }).IsChannelAvailable(VerificationChannel.Phone));
    }

    [Fact]
    public void Email_availability_follows_the_transport()
    {
        Assert.True(Sender(new FakeEmailSender { IsConfigured = true }).IsChannelAvailable(VerificationChannel.Email));
        Assert.False(Sender(new FakeEmailSender { IsConfigured = false }).IsChannelAvailable(VerificationChannel.Email));
    }

    [Fact]
    public async Task An_unconfigured_channel_reports_unavailable_rather_than_failed()
    {
        var result = await Sender(new FakeEmailSender { IsConfigured = false })
            .SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        Assert.False(result.IsDelivered);
        Assert.False(result.IsChannelAvailable);
    }

    [Fact]
    public void Development_can_verify_email_with_no_provider_configured()
    {
        // Without this, a fresh checkout — which has no Email:ConnectionString — cannot create a
        // single account: the send endpoint answers VERIF_005 and registration is unreachable
        // until somebody provisions an Azure resource.
        Assert.True(
            Sender(new FakeEmailSender { IsConfigured = false }, environment: Environments.Development)
                .IsChannelAvailable(VerificationChannel.Email));
    }

    [Fact]
    public void DevMode_enables_log_transport_in_development_even_when_email_is_configured()
    {
        var config = new AppConfiguration();
        config.Email.DevMode = true;

        var sender = Sender(
            new FakeEmailSender { IsConfigured = true },
            environment: Environments.Development,
            configuration: config);

        Assert.True(sender.IsChannelAvailable(VerificationChannel.Email));
    }

    [Fact]
    public async Task The_log_transport_never_touches_the_email_provider()
    {
        var email = new FakeEmailSender { IsConfigured = false, Throws = true };

        var result = await Sender(email, environment: Environments.Development)
            .SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        // Throws = true, and no exception: the provider was not called at all. If the log transport
        // ever fell through to it, this is where that shows up.
        Assert.True(result.IsDelivered);
        Assert.Null(email.SentTo);
    }

    [Fact]
    public async Task The_log_transport_stays_out_of_production()
    {
        // The one thing this fallback must never do. A production host with a missing connection
        // string has to fail loudly, not start writing live codes into the application log.
        var result = await Sender(new FakeEmailSender { IsConfigured = false }, environment: Environments.Production)
            .SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        Assert.False(result.IsDelivered);
        Assert.False(result.IsChannelAvailable);
    }

    [Fact]
    public async Task A_missing_template_is_a_failure_not_a_skip()
    {
        // The one place this service departs from the notification orchestrator's rules. There, a
        // template with nothing for a channel is a deliberate omission and a skip. Here
        // ACCOUNT_VERIFICATION_CODE ships in a migration, so its absence is a broken database —
        // and reporting it as a skip would leave registration quietly impossible.
        var result = await Sender(
                new FakeEmailSender { IsConfigured = true },
                new FakeTemplateService { RendersAnything = false })
            .SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        Assert.False(result.IsDelivered);
        Assert.True(result.IsChannelAvailable);
    }

    [Fact]
    public async Task A_delivered_code_reaches_the_transport_with_the_rendered_body()
    {
        var email = new FakeEmailSender { IsConfigured = true, MessageId = "acs-123" };

        var result = await Sender(email).SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        Assert.True(result.IsDelivered);
        Assert.Equal("acs-123", result.MessageId);
        Assert.Equal("priya@example.com", email.SentTo);
        Assert.Equal(RenderedBody, email.SentBody);
    }

    [Fact]
    public async Task A_throwing_transport_becomes_a_failed_result_not_an_exception()
    {
        // The caller is answering an HTTP request. A provider outage has to come back as an error
        // it can shape into a 500 with a code, not as an unhandled exception halfway through.
        var result = await Sender(new FakeEmailSender { IsConfigured = true, Throws = true })
            .SendAsync(VerificationChannel.Email, "priya@example.com", "482913", 10);

        Assert.False(result.IsDelivered);
        Assert.True(result.IsChannelAvailable);
    }

    [Fact]
    public async Task The_code_is_passed_to_the_template_rather_than_formatted_here()
    {
        var templates = new FakeTemplateService();

        await Sender(new FakeEmailSender { IsConfigured = true }, templates)
            .SendAsync(VerificationChannel.Email, "priya@example.com", "000482", 10);

        // Leading zeros survive as a string. Passing an int would render "482", which is a code the
        // user cannot type back — and it would fail for roughly one signup in a thousand.
        Assert.Equal("000482", templates.LastValues?["code"]);
        Assert.Equal(10, templates.LastValues?["expiryMinutes"]);
    }

    private sealed class FakeEmailSender : IEmailSender
    {
        public bool IsConfigured { get; set; }
        public bool Throws { get; set; }
        public string? MessageId { get; set; }

        public string? SentTo { get; private set; }
        public string? SentBody { get; private set; }

        public Task<string?> SendAsync(string toEmail, string? toName, string subject, string htmlBody,
            string? fromAddressOverride = null, CancellationToken cancellationToken = default)
        {
            if (Throws)
            {
                throw new InvalidOperationException("provider is down");
            }

            SentTo = toEmail;
            SentBody = htmlBody;
            return Task.FromResult(MessageId);
        }
    }

    private sealed class FakeHostEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = Environments.Production;
        public string ApplicationName { get; set; } = "SkillOS.Tests";
        public string ContentRootPath { get; set; } = string.Empty;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class FakeTemplateService : INotificationTemplateService
    {
        public bool RendersAnything { get; set; } = true;
        public IDictionary<string, object>? LastValues { get; private set; }

        public Task<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>> RenderForChannelsAsync(
            string templateKey, NotificationChannelFlags channels, IDictionary<string, object> values,
            CancellationToken cancellationToken = default)
        {
            LastValues = values;

            var rendered = new Dictionary<NotificationChannel, RenderedTemplate>();
            if (RendersAnything)
            {
                rendered[NotificationChannel.Email] = RenderedTemplate.Success(RenderedBody, subject: "Your code");
            }

            return Task.FromResult<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>>(rendered);
        }

        public Task<string?> GetProviderTemplateIdAsync(string templateKey, NotificationChannel channel,
            CancellationToken cancellationToken = default) => Task.FromResult<string?>(null);
    }
}
