using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohort;

public class UpdateCohortValidator : LocalizedValidatorBase<UpdateCohortCommand>
{
    public UpdateCohortValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.Name);
        MaximumLength(x => x.Name, 200);
        NotEmpty(x => x.Code);
        MaximumLength(x => x.Code, 50);
        NotEmpty(x => x.Timezone);
        MaximumLength(x => x.Timezone, 64);
        NotEmpty(x => x.StartDate);
        NotEmpty(x => x.EndDate)
            .GreaterThan(x => x.StartDate)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("End date must be after start date.");

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("Min seats can't exceed max seats.");
    }
}
