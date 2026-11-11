using System;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using Xunit;

namespace SkillOS.Tests.Api;

public class RegisterLearnerValidationTests
{
    private readonly RegisterLearnerValidator _validator = new();

    private static RegisterLearnerCommand CreateValidCommand() => new()
    {
        FirstName = "Alex",
        LastName = "Morgan",
        Email = "alex.morgan@enterprise.com",
        Phone = "+1 212 312 3123",
        Password = "SecurePassword123!",
        AgreeTerms = true,
        EmailVerificationToken = Guid.NewGuid(),
    };

    [Fact]
    public void GetResolvedFullName_CombinesFirstAndLastName()
    {
        var cmd = new RegisterLearnerCommand
        {
            FirstName = "Ada",
            LastName = "Lovelace"
        };

        Assert.Equal("Ada Lovelace", cmd.GetResolvedFullName());
    }

    [Fact]
    public void Validator_Succeeds_WhenAllFieldsAreValid()
    {
        var cmd = CreateValidCommand();
        var result = _validator.Validate(cmd);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("+1 212 312 3123")]
    [InlineData("+91 98765 43210")]
    [InlineData("+44 20 7946 0018")]
    [InlineData("212312312312")]
    [InlineData("+61412345678")]
    public void Validator_Succeeds_WithInternationalPhoneFormats(string validPhone)
    {
        var cmd = CreateValidCommand();
        cmd.Phone = validPhone;

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("123")]
    [InlineData("abcde")]
    [InlineData("++1234567890")]
    [InlineData("00000000000000000000000000000")]
    public void Validator_Fails_WhenPhoneIsInvalid(string invalidPhone)
    {
        var cmd = CreateValidCommand();
        cmd.Phone = invalidPhone;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.Phone));
    }

    [Fact]
    public void Validator_Succeeds_WhenPhoneIsOmitted()
    {
        var cmd = CreateValidCommand();
        cmd.Phone = "";

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validator_Succeeds_WhenOnlyFullNameIsProvided()
    {
        var cmd = CreateValidCommand();
        cmd.FirstName = "";
        cmd.LastName = "";
        cmd.FullName = "Alex Morgan";

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validator_Fails_WhenNoNameIsProvided()
    {
        var cmd = CreateValidCommand();
        cmd.FirstName = "";
        cmd.LastName = "";
        cmd.FullName = "";

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.FullName));
    }

    [Fact]
    public void Validator_Fails_WhenPasswordExceeds128Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Password = new string('A', 126) + "a1!"; // 129 characters (exceeds 128 max limit)

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.Password));
    }

    [Fact]
    public void Validator_Fails_WhenPasswordIsTooWeak()
    {
        var cmd = CreateValidCommand();
        cmd.Password = "weakpass";

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.Password));
    }

    [Fact]
    public void Validator_Fails_WhenEmailVerificationTokenIsEmpty()
    {
        var cmd = CreateValidCommand();
        cmd.EmailVerificationToken = Guid.Empty;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.EmailVerificationToken));
    }

    [Fact]
    public void Validator_Fails_WhenAgreeTermsIsFalse()
    {
        var cmd = CreateValidCommand();
        cmd.AgreeTerms = false;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(RegisterLearnerCommand.AgreeTerms));
    }

    [Fact]
    public void Validator_Fails_WhenCombinedFullNameExceeds200Characters()
    {
        var cmd = CreateValidCommand();
        cmd.FirstName = new string('A', 100);
        cmd.LastName = new string('B', 100); // 100 + 1 + 100 = 201 characters

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validator_Succeeds_WhenCombinedFullNameIsExactly200Characters()
    {
        var cmd = CreateValidCommand();
        cmd.FirstName = new string('A', 100);
        cmd.LastName = new string('B', 99); // 100 + 1 + 99 = 200 characters

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }
}
