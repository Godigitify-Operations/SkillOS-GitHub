using FluentValidation;
using SkillOS.Api.Features.CodeStudio.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.CodeStudio.Commands.RunCode;

public sealed class RunCodeValidator : LocalizedValidatorBase<RunCodeCommand>
{
    public RunCodeValidator()
    {
        NotEmpty(x => x.Language);
        RuleFor(x => x.Language)
            .Must(CodeStudioRules.IsSupportedLanguage)
            .When(x => !string.IsNullOrWhiteSpace(x.Language))
            .WithErrorCode(ErrorCodes.CodeStudio.UnsupportedLanguage);

        NotEmpty(x => x.SourceCode);
        MaximumLength(x => x.SourceCode, CodeStudioRules.MaxSourceCodeLength);
        MaximumLength(x => x.Stdin, CodeStudioRules.MaxStdinLength);
        MaximumLength(x => x.SetupSql, CodeStudioRules.MaxSetupSqlLength);
    }
}
