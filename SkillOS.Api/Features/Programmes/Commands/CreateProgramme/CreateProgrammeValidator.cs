using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Commands.CreateProgramme;

public class CreateProgrammeValidator : LocalizedValidatorBase<CreateProgrammeCommand>
{
    public CreateProgrammeValidator()
    {
        NotEmpty(x => x.Name);
        MaximumLength(x => x.Name, 250);
        MaximumLength(x => x.Code, 50);

        RuleFor(x => x.EducationLevel).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.ProgramMode).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Status).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.DurationYears)
            .InclusiveBetween(0.5m, 15m)
            .When(x => x.DurationYears.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.TuitionFee)
            .GreaterThanOrEqualTo(0m)
            .When(x => x.TuitionFee.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        MaximumLength(x => x.DegreeAwarded, 150);
        MaximumLength(x => x.EligibilityCriteria, 2000);
    }
}
