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
        MaximumLength(x => x.Description, 2000);
        NotEmpty(x => x.Timezone);
        MaximumLength(x => x.Timezone, 64);
        MaximumLength(x => x.Department, 100);
        MaximumLength(x => x.Section, 50);
        MaximumLength(x => x.Slug, 200);
        MaximumLength(x => x.Currency, 10);
        MaximumLength(x => x.RefundPolicy, 2000);
        MaximumLength(x => x.LiveSessionLink, 500);
        MaximumLength(x => x.CommunityLink, 500);

        RuleFor(x => x.DeliveryMode).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Visibility).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Status).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);

        NotEmpty(x => x.StartDate);
        NotEmpty(x => x.EndDate)
            .GreaterThan(x => x.StartDate)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
