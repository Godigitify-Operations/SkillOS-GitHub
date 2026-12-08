using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.CreateCohort;

public class CreateCohortValidator : LocalizedValidatorBase<CreateCohortCommand>
{
    public CreateCohortValidator()
    {
        NotEmpty(x => x.Name);
        MaximumLength(x => x.Name, 200);
        NotEmpty(x => x.Code);
        MaximumLength(x => x.Code, 50);
        MaximumLength(x => x.Description, 2000);
        NotEmpty(x => x.Timezone);
        MaximumLength(x => x.Timezone, 64);
        MaximumLength(x => x.Department, 100);
        MaximumLength(x => x.Section, 50);
        MaximumLength(x => x.RefundPolicy, 2000);
        MaximumLength(x => x.LiveSessionLink, 500);
        MaximumLength(x => x.CommunityLink, 500);

        RuleFor(x => x.CohortType).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.DeliveryMode).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Visibility).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Status).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);

        NotEmpty(x => x.StartDate)
            .Must(d => d.Date >= DateTime.UtcNow.Date)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
        NotEmpty(x => x.EndDate)
            .GreaterThan(x => x.StartDate)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        When(x => x.CohortType == CohortType.University, () =>
        {
            NotEmpty(x => x.UniversityId);
            NotNull(x => x.ProgrammeId);
        });

        When(x => x.CohortType == CohortType.Public, () =>
        {
            NotEmpty(x => x.CourseId);
            NotEmpty(x => x.Slug);
            MaximumLength(x => x.Slug, 200);
            NotEmpty(x => x.Currency);
            MaximumLength(x => x.Currency, 10);
            RuleFor(x => x.Price)
                .GreaterThanOrEqualTo(0)
                .When(x => x.Price.HasValue)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            NotNull(x => x.EnrollmentOpensAt);
            NotNull(x => x.EnrollmentClosesAt);
            RuleFor(x => x.EnrollmentClosesAt)
                .GreaterThanOrEqualTo(x => x.EnrollmentOpensAt!.Value)
                .When(x => x.EnrollmentOpensAt.HasValue && x.EnrollmentClosesAt.HasValue)
                .WithErrorCode(ErrorCodes.Cohort.EnrollmentWindowInvalid);
            RuleFor(x => x.EnrollmentClosesAt)
                .LessThan(x => x.StartDate)
                .When(x => x.EnrollmentClosesAt.HasValue)
                .WithErrorCode(ErrorCodes.Cohort.EnrollmentClosesAfterStart);
        });
    }
}
