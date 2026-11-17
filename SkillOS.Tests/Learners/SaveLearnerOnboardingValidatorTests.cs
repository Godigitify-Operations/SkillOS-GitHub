using SkillOS.Api.Features.Learners.Commands;
using SkillOS.Services.Errors;
using Xunit;

namespace SkillOS.Tests.Learners;

public class SaveLearnerOnboardingValidatorTests
{
    private readonly SaveLearnerOnboardingValidator _validator = new();

    private static SaveLearnerOnboardingCommand CreateValidCommand() => new()
    {
        Stage = "Undergraduate",
        Course = "B.Tech Computer Science & Engineering (CSE)",
        Institution = "Indian Institute of Technology Bombay",
        TargetRole = "Software Development Engineer (SDE 1 / SDE 2)",
        Language = "English (Professional)",
        AssessmentStatus = "completed",
        IsComplete = true,
    };

    [Fact]
    public void Validator_Succeeds_WhenAllFieldsAreValid()
    {
        var cmd = CreateValidCommand();
        var result = _validator.Validate(cmd);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("School")]
    [InlineData("Diploma")]
    [InlineData("Undergraduate")]
    [InlineData("Postgraduate")]
    [InlineData("Working Professional")]
    [InlineData("Career Switcher")]
    public void Validator_Succeeds_WithAllowedEducationStages(string stage)
    {
        var cmd = CreateValidCommand();
        cmd.Stage = stage;

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validator_Succeeds_WhenStageIsOther_AndCustomStageIsProvided()
    {
        var cmd = CreateValidCommand();
        cmd.Stage = "Other";
        cmd.CustomStage = "Autonomous Systems Engineer";

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Validator_Fails_WhenStageIsOther_AndCustomStageIsBlank(string? customStage)
    {
        var cmd = CreateValidCommand();
        cmd.Stage = "Other";
        cmd.CustomStage = customStage;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.CustomStage)
                                            && (e.ErrorCode == ErrorCodes.Validation.Required || e.ErrorMessage == "Please enter your custom education or career stage."));
    }

    [Theory]
    [InlineData("Kindergarten")]
    [InlineData("Astronaut")]
    [InlineData("RandomStage")]
    public void Validator_Fails_WhenEducationStageIsInvalid(string invalidStage)
    {
        var cmd = CreateValidCommand();
        cmd.Stage = invalidStage;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Stage)
                                            && e.ErrorCode == ErrorCodes.Validation.InvalidFormat);
    }

    [Theory]
    [InlineData("started")]
    [InlineData("skipped")]
    [InlineData("completed")]
    public void Validator_Succeeds_WithAllowedAssessmentStatuses(string status)
    {
        var cmd = CreateValidCommand();
        cmd.AssessmentStatus = status;

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("pending")]
    [InlineData("failed")]
    [InlineData("arbitrary_status")]
    public void Validator_Fails_WhenAssessmentStatusIsInvalid(string invalidStatus)
    {
        var cmd = CreateValidCommand();
        cmd.AssessmentStatus = invalidStatus;

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.AssessmentStatus)
                                            && e.ErrorCode == ErrorCodes.Validation.InvalidFormat);
    }

    [Fact]
    public void Validator_Fails_WhenStageExceeds100Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Stage = new string('A', 101);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Stage)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenCourseExceeds250Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Course = new string('A', 251);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Course)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenInstitutionExceeds250Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Institution = new string('A', 251);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Institution)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenTargetRoleExceeds200Characters()
    {
        var cmd = CreateValidCommand();
        cmd.TargetRole = new string('A', 201);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.TargetRole)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenLanguageExceeds100Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Language = new string('A', 101);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Language)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenAssessmentStatusExceeds50Characters()
    {
        var cmd = CreateValidCommand();
        cmd.AssessmentStatus = new string('A', 51);

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.AssessmentStatus)
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Fails_WhenSkillsCountExceeds20()
    {
        var cmd = CreateValidCommand();
        cmd.Skills = Enumerable.Range(1, 21).Select(i => $"Skill {i}").ToList();

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SaveLearnerOnboardingCommand.Skills)
                                            && e.ErrorCode == ErrorCodes.Validation.InvalidRange);
    }

    [Fact]
    public void Validator_Fails_WhenSingleSkillExceeds100Characters()
    {
        var cmd = CreateValidCommand();
        cmd.Skills = new List<string> { "Normal Skill", new string('S', 101) };

        var result = _validator.Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName.StartsWith(nameof(SaveLearnerOnboardingCommand.Skills))
                                            && e.ErrorCode == ErrorCodes.Validation.MaxLength);
    }

    [Fact]
    public void Validator_Succeeds_WhenSkillsCountIs20OrLess()
    {
        var cmd = CreateValidCommand();
        cmd.Skills = Enumerable.Range(1, 20).Select(i => $"Skill {i}").ToList();

        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }
}
