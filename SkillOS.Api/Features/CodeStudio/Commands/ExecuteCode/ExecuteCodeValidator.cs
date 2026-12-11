using FluentValidation;
using SkillOS.Api.Features.CodeStudio.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.CodeStudio.Commands.ExecuteCode;

public sealed class ExecuteCodeValidator : LocalizedValidatorBase<ExecuteCodeCommand>
{
    public ExecuteCodeValidator()
    {
        NotEmpty(x => x.Language);
        RuleFor(x => x.Language)
            .Must(CodeStudioRules.IsSupportedLanguage)
            .When(x => !string.IsNullOrWhiteSpace(x.Language))
            .WithErrorCode(ErrorCodes.CodeStudio.UnsupportedLanguage);

        NotEmpty(x => x.SourceCode);
        MaximumLength(x => x.SourceCode, CodeStudioRules.MaxSourceCodeLength);
        MaximumLength(x => x.SetupSql, CodeStudioRules.MaxSetupSqlLength);

        RuleFor(x => x.TestCases)
            .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
            .Must(tc => tc is null || tc.Count <= CodeStudioRules.MaxTestCasesPerRequest)
            .WithErrorCode(ErrorCodes.CodeStudio.TooManyTestCases)
            .Must(tc => tc is null || tc.Sum(item => (long)Math.Max(0, item.PointsWeight)) <= CodeStudioRules.MaxTotalPointsWeight)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.TestCases).ChildRules(tc =>
        {
            tc.RuleFor(t => t.TestCaseId)
                .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
            tc.RuleFor(t => t.Input)
                .MaximumLength(CodeStudioRules.MaxTestCaseTextLength)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);
            tc.RuleFor(t => t.ExpectedOutput)
                .NotNull().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(CodeStudioRules.MaxTestCaseTextLength)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);
            tc.RuleFor(t => t.PointsWeight)
                .GreaterThanOrEqualTo(0)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
        });
    }
}
