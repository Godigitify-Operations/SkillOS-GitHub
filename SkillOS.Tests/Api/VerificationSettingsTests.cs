using SkillOS.Services.Configuration;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace SkillOS.Tests.Api;

/// <summary>
/// A fresh checkout has no <c>Verification</c> section, so what binding does with an absent one is
/// not a detail — it is the configuration every new contributor runs with.
///
/// These went through <c>VerificationSettings.From</c> before the settings were consolidated into
/// <see cref="AppConfiguration"/>. They are pointed at the new binder rather than deleted: the
/// defaults they pin are the same defaults, and the failure they guard against — a regression to
/// <c>Get&lt;T&gt;()</c>, which returns null for a missing section and leaves every number at zero —
/// is now a failure the whole application would share rather than one feature.
/// </summary>
public class VerificationSettingsTests
{
    private static VerificationOptions Verification(params (string Key, string Value)[] values) =>
        AppConfiguration.Initialize(
            new ConfigurationBuilder()
                .AddInMemoryCollection(values.Select(v => new KeyValuePair<string, string?>(v.Key, v.Value)))
                .Build())
            .Verification;

    [Fact]
    public void A_missing_section_leaves_every_default_in_place()
    {
        var settings = Verification();

        Assert.Equal(10, settings.CodeExpiryMinutes);
        Assert.Equal(30, settings.VerifiedTokenMinutes);
        Assert.Equal(5, settings.MaxAttempts);
        Assert.Equal(60, settings.ResendCooldownSeconds);
        Assert.Equal(5, settings.MaxSendsPerHour);
    }

    [Fact]
    public void Phone_verification_is_not_required_by_default()
    {
        // The single most consequential default here. There is no SMS provider, so no phone code
        // can ever be delivered — requiring one by default makes registration impossible rather
        // than stricter, and it would look like a broken endpoint rather than a config choice.
        Assert.False(Verification().RequirePhoneVerification);
    }

    [Fact]
    public void A_partial_section_overrides_only_what_it_names()
    {
        var settings = Verification(("Verification:MaxAttempts", "3"));

        Assert.Equal(3, settings.MaxAttempts);
        Assert.Equal(10, settings.CodeExpiryMinutes);
        Assert.Equal(5, settings.MaxSendsPerHour);
    }
}
