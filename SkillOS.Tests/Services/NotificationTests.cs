using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Implementations;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace SkillOS.Tests.Services;

/// <summary>
/// The two behaviours the notification hub exists for, pinned without a database or a provider:
/// one message rendering per channel, and channels failing independently.
///
/// Both are testable in isolation precisely because the orchestrator takes
/// <c>IEnumerable&lt;INotificationChannel&gt;</c> and an <c>INotificationTemplateService</c> rather
/// than reaching for either itself.
/// </summary>
public class LiquidRendererTests
{
    private static LiquidRenderer Renderer() => new(NullLogger<LiquidRenderer>.Instance);

    [Fact]
    public async Task Substitutes_placeholders()
    {
        var result = await Renderer().RenderAsync(
            "Hi {{ name }}, {{ count }} scholarships match your profile.",
            new Dictionary<string, object> { ["name"] = "Priya", ["count"] = 3 });

        Assert.True(result.IsSuccess);
        Assert.Equal("Hi Priya, 3 scholarships match your profile.", result.Content);
    }

    [Fact]
    public async Task Does_not_html_encode()
    {
        // The reason LiquidRenderer passes NullEncoder rather than Fluid's default HtmlEncoder.
        // With the default this renders "O&#39;Brien", which is correct for a web page and wrong
        // for an SMS, a push title, or an in-app row — none of which are HTML.
        var result = await Renderer().RenderAsync(
            "Welcome {{ name }}",
            new Dictionary<string, object> { ["name"] = "O'Brien" });

        Assert.True(result.IsSuccess);
        Assert.Equal("Welcome O'Brien", result.Content);
    }

    [Fact]
    public async Task Supports_conditionals_on_every_channel()
    {
        // The capability the regex renderer could not offer, which is why SMS and WhatsApp had to
        // use a different engine from email before this port.
        var result = await Renderer().RenderAsync(
            "{% if days <= 3 %}Closing soon!{% else %}{{ days }} days left{% endif %}",
            new Dictionary<string, object> { ["days"] = 2 });

        Assert.True(result.IsSuccess);
        Assert.Equal("Closing soon!", result.Content);
    }

    [Fact]
    public async Task Missing_value_renders_empty_rather_than_leaving_the_placeholder()
    {
        // A blank looks like nothing; a stray "{{ middleName }}" in a delivered message looks like
        // a bug to the person reading it. Required values are caught earlier, against
        // NotificationTemplate.Placeholders.
        var result = await Renderer().RenderAsync(
            "Hi {{ name }}{{ suffix }}",
            new Dictionary<string, object> { ["name"] = "Priya" });

        Assert.True(result.IsSuccess);
        Assert.Equal("Hi Priya", result.Content);
    }

    [Fact]
    public async Task Empty_template_is_a_failure_not_an_empty_string()
    {
        // What makes "this event doesn't go out by SMS" a skip rather than a blank text message.
        var result = await Renderer().RenderAsync(null, new Dictionary<string, object>());

        Assert.False(result.IsSuccess);
    }

    [Fact]
    public async Task Broken_template_fails_without_throwing()
    {
        var result = await Renderer().RenderAsync(
            "{% if unclosed %}oops",
            new Dictionary<string, object>());

        Assert.False(result.IsSuccess);
        Assert.NotNull(result.ErrorMessage);
    }
}

public class NotificationChannelOrchestratorTests
{
    private static readonly RecipientInfo Recipient = new()
    {
        UserId = Guid.NewGuid(),
        DisplayName = "Priya",
        Email = "priya@example.com",
        Phone = "+919999999999",
    };

    [Fact]
    public async Task Delivers_to_every_requested_channel_from_one_request()
    {
        var orchestrator = new NotificationChannelOrchestrator(
            [new FakeChannel(NotificationChannel.Email), new FakeChannel(NotificationChannel.InApp)],
            new FakeTemplateService(NotificationChannel.Email, NotificationChannel.InApp),
            NullLogger<NotificationChannelOrchestrator>.Instance);

        var results = await orchestrator.DeliverAsync(
            new NotificationRequest
            {
                UserId = Recipient.UserId,
                TemplateKey = "TEST",
                Channels = NotificationChannelFlags.DigitalOnly,
            },
            Recipient,
            Guid.NewGuid());

        Assert.Equal(2, results.Count);
        Assert.All(results, r => Assert.True(r.IsSuccess));
    }

    [Fact]
    public async Task A_failing_channel_does_not_stop_the_others()
    {
        // The isolation guarantee. If this regresses, one provider outage silently costs every
        // other channel on every notification.
        var orchestrator = new NotificationChannelOrchestrator(
            [new ThrowingChannel(NotificationChannel.Email), new FakeChannel(NotificationChannel.InApp)],
            new FakeTemplateService(NotificationChannel.Email, NotificationChannel.InApp),
            NullLogger<NotificationChannelOrchestrator>.Instance);

        var results = await orchestrator.DeliverAsync(
            new NotificationRequest { TemplateKey = "TEST", Channels = NotificationChannelFlags.DigitalOnly },
            Recipient,
            Guid.NewGuid());

        Assert.True(results.Single(r => r.Channel == NotificationChannel.InApp).IsSuccess);

        var email = results.Single(r => r.Channel == NotificationChannel.Email);
        Assert.False(email.IsSuccess);
        Assert.False(email.IsSkipped);
    }

    [Fact]
    public async Task An_unconfigured_channel_is_skipped_not_failed()
    {
        // The distinction that keeps "SMS isn't set up yet" out of the error logs while leaving a
        // real SMS outage visible in them.
        var orchestrator = new NotificationChannelOrchestrator(
            [new FakeChannel(NotificationChannel.Sms) { IsEnabledOverride = false }],
            new FakeTemplateService(NotificationChannel.Sms),
            NullLogger<NotificationChannelOrchestrator>.Instance);

        var result = Assert.Single(await orchestrator.DeliverAsync(
            new NotificationRequest { TemplateKey = "TEST", Channels = NotificationChannelFlags.Sms },
            Recipient,
            Guid.NewGuid()));

        Assert.True(result.IsSkipped);
        Assert.False(result.IsSuccess);
    }

    [Fact]
    public async Task A_channel_the_template_says_nothing_on_is_skipped()
    {
        var orchestrator = new NotificationChannelOrchestrator(
            [new FakeChannel(NotificationChannel.Email), new FakeChannel(NotificationChannel.InApp)],
            // Email only — the template has no in-app body.
            new FakeTemplateService(NotificationChannel.Email),
            NullLogger<NotificationChannelOrchestrator>.Instance);

        var results = await orchestrator.DeliverAsync(
            new NotificationRequest { TemplateKey = "TEST", Channels = NotificationChannelFlags.DigitalOnly },
            Recipient,
            Guid.NewGuid());

        Assert.True(results.Single(r => r.Channel == NotificationChannel.Email).IsSuccess);
        Assert.True(results.Single(r => r.Channel == NotificationChannel.InApp).IsSkipped);
    }

    [Fact]
    public async Task A_requested_channel_with_no_implementation_is_reported()
    {
        // Otherwise asking for Push before anyone wrote a PushChannel returns a cheerful success
        // with one fewer result than channels asked for, and nobody notices.
        var orchestrator = new NotificationChannelOrchestrator(
            [new FakeChannel(NotificationChannel.Email)],
            new FakeTemplateService(NotificationChannel.Email, NotificationChannel.Push),
            NullLogger<NotificationChannelOrchestrator>.Instance);

        var results = await orchestrator.DeliverAsync(
            new NotificationRequest
            {
                TemplateKey = "TEST",
                Channels = NotificationChannelFlags.Email | NotificationChannelFlags.Push,
            },
            Recipient,
            Guid.NewGuid());

        Assert.Equal(2, results.Count);
        Assert.True(results.Single(r => r.Channel == NotificationChannel.Push).IsSkipped);
    }

    // ── Doubles ──────────────────────────────────────────────────────────────────────────────

    private sealed class FakeChannel(NotificationChannel channel) : INotificationChannel
    {
        public bool IsEnabledOverride { get; init; } = true;

        public NotificationChannel ChannelType => channel;
        public bool IsEnabled => IsEnabledOverride;
        public bool CanReach(RecipientInfo recipient) => true;

        public Task<ChannelDeliveryResult> SendAsync(ChannelNotificationRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(ChannelDeliveryResult.Success(channel, "fake-id"));
    }

    private sealed class ThrowingChannel(NotificationChannel channel) : INotificationChannel
    {
        public NotificationChannel ChannelType => channel;
        public bool IsEnabled => true;
        public bool CanReach(RecipientInfo recipient) => true;

        public Task<ChannelDeliveryResult> SendAsync(ChannelNotificationRequest request, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("provider is down");
    }

    private sealed class FakeTemplateService(params NotificationChannel[] available) : INotificationTemplateService
    {
        public Task<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>> RenderForChannelsAsync(
            string templateKey,
            NotificationChannelFlags channels,
            IDictionary<string, object> values,
            CancellationToken cancellationToken = default)
        {
            IReadOnlyDictionary<NotificationChannel, RenderedTemplate> rendered = available
                .ToDictionary(c => c, c => RenderedTemplate.Success($"body for {c}", "subject", "title"));

            return Task.FromResult(rendered);
        }

        public Task<string?> GetProviderTemplateIdAsync(
            string templateKey,
            NotificationChannel channel,
            CancellationToken cancellationToken = default) => Task.FromResult<string?>(null);
    }
}
