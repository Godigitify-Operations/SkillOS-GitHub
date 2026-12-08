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
        NotEmpty(x => x.Timezone);
        MaximumLength(x => x.Timezone, 64);
        NotEmpty(x => x.StartDate)
            .Must(d => d.Date >= DateTime.UtcNow.Date)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("Start date must be today or a future date.");
        NotEmpty(x => x.EndDate)
            .GreaterThan(x => x.StartDate)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("End date must be after start date.");

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("Min seats can't exceed max seats.");

        When(x => x.CohortType == CohortType.University, () =>
        {
            NotEmpty(x => x.UniversityId).WithMessage("University is required for university cohorts.");
            NotNull(x => x.ProgrammeId).WithMessage("Programme is required for university cohorts.");
        });

        When(x => x.CohortType == CohortType.Public, () =>
        {
            NotEmpty(x => x.CourseId).WithMessage("Course is required for public cohorts.");
            NotEmpty(x => x.Slug).WithMessage("URL slug is required for public cohorts.");
            MaximumLength(x => x.Slug, 200);
            NotEmpty(x => x.Currency);
            MaximumLength(x => x.Currency, 10);
            RuleFor(x => x.Price)
                .GreaterThanOrEqualTo(0)
                .When(x => x.Price.HasValue)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            NotNull(x => x.EnrollmentOpensAt).WithMessage("Enrollment opens date is required.");
            NotNull(x => x.EnrollmentClosesAt).WithMessage("Enrollment closes date is required.");
            RuleFor(x => x.EnrollmentClosesAt)
                .GreaterThanOrEqualTo(x => x.EnrollmentOpensAt!.Value)
                .When(x => x.EnrollmentOpensAt.HasValue && x.EnrollmentClosesAt.HasValue)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange)
                .WithMessage("Enrollment close must be on or after enrollment opens.");
            RuleFor(x => x.EnrollmentClosesAt)
                .LessThan(x => x.StartDate)
                .When(x => x.EnrollmentClosesAt.HasValue)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange)
                .WithMessage("Enrollment must close before the cohort starts.");
        });
    }
}
