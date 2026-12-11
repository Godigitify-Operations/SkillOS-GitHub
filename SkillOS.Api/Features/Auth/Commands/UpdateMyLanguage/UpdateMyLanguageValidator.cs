using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Common;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyLanguage;

public sealed class UpdateMyLanguageValidator : LocalizedValidatorBase<UpdateMyLanguageCommand>
{
    public UpdateMyLanguageValidator()
    {
        NotEmpty(x => x.LanguageCode);
        RuleFor(x => x.LanguageCode)
            .Must(code => code != null && code.Trim().ToLowerInvariant() is LanguageCodes.English or LanguageCodes.Hindi)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
