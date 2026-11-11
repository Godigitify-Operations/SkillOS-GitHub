using SkillOS.Api.Features.Registration.Commands.SendVerificationCode;
using SkillOS.Api.Features.Registration.Commands.VerifyCode;
using SkillOS.Domain.Enum;
using Xunit;

namespace SkillOS.Tests.Api;

public class VerificationPurposeValidationTests
{
    private readonly SendVerificationCodeValidator _sendValidator = new();
    private readonly VerifyCodeValidator _verifyValidator = new();

    [Fact]
    public void SendCodeValidator_Fails_WhenPurposeIsUndefinedEnum()
    {
        var cmd = new SendVerificationCodeCommand
        {
            Channel = VerificationChannel.Email,
            Destination = "test@example.com",
            Purpose = (VerificationPurpose)999,
        };

        var result = _sendValidator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SendVerificationCodeCommand.Purpose));
    }

    [Theory]
    [InlineData(VerificationPurpose.Registration)]
    [InlineData(VerificationPurpose.PasswordReset)]
    public void SendCodeValidator_Succeeds_WhenPurposeIsValid(VerificationPurpose purpose)
    {
        var cmd = new SendVerificationCodeCommand
        {
            Channel = VerificationChannel.Email,
            Destination = "test@example.com",
            Purpose = purpose,
        };

        var result = _sendValidator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void VerifyCodeValidator_Fails_WhenPurposeIsUndefinedEnum()
    {
        var cmd = new VerifyCodeCommand
        {
            Channel = VerificationChannel.Email,
            Destination = "test@example.com",
            Code = "123456",
            Purpose = (VerificationPurpose)999,
        };

        var result = _verifyValidator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(VerifyCodeCommand.Purpose));
    }

    [Fact]
    public void VerifyCodeValidator_Succeeds_WhenPurposeIsNull()
    {
        var cmd = new VerifyCodeCommand
        {
            Channel = VerificationChannel.Email,
            Destination = "test@example.com",
            Code = "123456",
            Purpose = null,
        };

        var result = _verifyValidator.Validate(cmd);
        Assert.True(result.IsValid);
    }
}
