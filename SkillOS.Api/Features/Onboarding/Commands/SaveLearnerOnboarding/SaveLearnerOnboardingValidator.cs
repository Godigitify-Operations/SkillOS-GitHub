using System;
using System.Collections.Generic;
using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Onboarding.Commands.SaveLearnerOnboarding;

public class SaveLearnerOnboardingValidator : LocalizedValidatorBase<SaveLearnerOnboardingCommand>
{
    public static readonly HashSet<string> AllowedStages = new(StringComparer.OrdinalIgnoreCase)
    {
        "School",
        "Diploma",
        "Undergraduate",
        "Postgraduate",
        "Working Professional",
        "Career Switcher",
        "Other",
    };

    public static readonly HashSet<string> AllowedAssessmentStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "started",
        "skipped",
        "completed",
    };

    public SaveLearnerOnboardingValidator()
    {
        RuleFor(x => x.Stage)
            .MaximumLength(100)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .Must(s => string.IsNullOrWhiteSpace(s) || AllowedStages.Contains(s.Trim()))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.CustomStage)
            .Cascade(CascadeMode.Stop)
            .Must(cs => !string.IsNullOrWhiteSpace(cs))
            .When(x => string.Equals(x.Stage?.Trim(), "Other", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(100)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.Skills)
            .Must(s => s == null || s.Count <= 20)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Skills)
            .MaximumLength(100)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.Course)
            .MaximumLength(250)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.Institution)
            .MaximumLength(250)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.TargetRole)
            .MaximumLength(200)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.TargetRoles)
            .Must(r => r == null || r.Count <= 10)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.TargetRoles)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(150)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.Language)
            .MaximumLength(100)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.AssessmentStatus)
            .MaximumLength(50)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .Must(s => string.IsNullOrWhiteSpace(s) || AllowedAssessmentStatuses.Contains(s.Trim()))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
