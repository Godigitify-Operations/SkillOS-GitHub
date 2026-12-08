using FluentValidation;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Commands.CreateCohort;

public class CreateCohortValidator : AbstractValidator<CreateCohortCommand>
{
    public CreateCohortValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Timezone).NotEmpty().MaximumLength(64);
        RuleFor(x => x.StartDate)
            .NotEmpty()
            .Must(d => d.Date >= DateTime.UtcNow.Date)
            .WithMessage("Start date must be today or a future date.");
        RuleFor(x => x.EndDate)
            .NotEmpty()
            .GreaterThan(x => x.StartDate)
            .WithMessage("End date must be after start date.");

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithMessage("Min seats can't exceed max seats.");

        When(x => x.CohortType == CohortType.University, () =>
        {
            RuleFor(x => x.UniversityId).NotEmpty().WithMessage("University is required for university cohorts.");
            RuleFor(x => x.ProgrammeId).NotNull().WithMessage("Programme is required for university cohorts.");
        });

        When(x => x.CohortType == CohortType.Public, () =>
        {
            RuleFor(x => x.CourseId).NotEmpty().WithMessage("Course is required for public cohorts.");
            RuleFor(x => x.Slug).NotEmpty().MaximumLength(200).WithMessage("URL slug is required for public cohorts.");
            RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
            RuleFor(x => x.Price).GreaterThanOrEqualTo(0).When(x => x.Price.HasValue);
            RuleFor(x => x.EnrollmentOpensAt).NotNull().WithMessage("Enrollment opens date is required.");
            RuleFor(x => x.EnrollmentClosesAt)
                .NotNull().WithMessage("Enrollment closes date is required.")
                .GreaterThanOrEqualTo(x => x.EnrollmentOpensAt!.Value)
                .When(x => x.EnrollmentOpensAt.HasValue && x.EnrollmentClosesAt.HasValue)
                .WithMessage("Enrollment close must be on or after enrollment opens.");
            RuleFor(x => x.EnrollmentClosesAt)
                .LessThan(x => x.StartDate)
                .When(x => x.EnrollmentClosesAt.HasValue)
                .WithMessage("Enrollment must close before the cohort starts.");
        });
    }
}
