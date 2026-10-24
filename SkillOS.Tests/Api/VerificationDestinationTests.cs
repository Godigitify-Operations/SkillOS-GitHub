using SkillOS.Api.Features.Registration;
using SkillOS.Domain.Enum;
using Xunit;

namespace SkillOS.Tests.Api;

/// <summary>
/// Normalization is what makes the whole registration flow hold together, and it holds together
/// only if three separate handlers turn the same typed address into the same stored string. These
/// pin that: a difference here does not throw or fail a build, it silently produces a verification
/// that proves an address the account is not created with.
/// </summary>
public class VerificationDestinationTests
{
    [Theory]
    [InlineData("Priya@Example.com", "priya@example.com")]
    [InlineData("  priya@example.com  ", "priya@example.com")]
    [InlineData("PRIYA@EXAMPLE.COM", "priya@example.com")]
    public void Email_case_and_surrounding_space_do_not_make_a_different_address(string typed, string expected)
    {
        Assert.Equal(expected, VerificationDestination.NormalizeEmail(typed));
    }

    [Fact]
    public void Email_normalization_leaves_dots_and_plus_tags_alone()
    {
        // The "helpful" version of this strips Gmail dots and +tags. It is wrong: it decides two
        // addresses the user considers separate are one, and quietly blocks the second signup.
        Assert.Equal("p.riya+scholarships@example.com",
            VerificationDestination.NormalizeEmail("P.Riya+Scholarships@example.com"));
    }

    [Theory]
    [InlineData("+91 98765 43210", "+919876543210")]
    [InlineData("+91-98765-43210", "+919876543210")]
    [InlineData("(020) 7946 0018", "02079460018")]
    public void Phone_punctuation_is_stripped_and_the_plus_is_kept(string typed, string expected)
    {
        Assert.Equal(expected, VerificationDestination.NormalizePhone(typed));
    }

    [Fact]
    public void Phone_normalization_does_not_invent_a_country_code()
    {
        // Converting to E.164 needs a country to assume, and assuming one turns a valid foreign
        // number into a different valid number. A national-format number stays its own string.
        Assert.Equal("9876543210", VerificationDestination.NormalizePhone("98765 43210"));
    }

    [Fact]
    public void Normalize_routes_by_channel()
    {
        Assert.Equal("priya@example.com",
            VerificationDestination.Normalize(VerificationChannel.Email, " Priya@Example.com "));
        Assert.Equal("+919876543210",
            VerificationDestination.Normalize(VerificationChannel.Phone, "+91 98765 43210"));
    }

    [Fact]
    public void Generated_codes_are_always_six_typeable_digits()
    {
        // The D6 format matters as much as the range: an integer that renders as "482" is a code
        // the user cannot type back, and it would surface only as an intermittent failed signup.
        for (var i = 0; i < 2_000; i++)
        {
            var code = VerificationDestination.GenerateCode();

            Assert.Equal(6, code.Length);
            Assert.All(code, c => Assert.InRange(c, '0', '9'));
        }
    }
}
