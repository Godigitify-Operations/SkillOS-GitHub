using FluentValidation;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateInstituteContest;

public sealed class CreateInstituteContestValidator : LocalizedValidatorBase<CreateInstituteContestCommand>
{
    public CreateInstituteContestValidator()
    {
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 200);

        NotEmpty(x => x.Code);
        MaximumLength(x => x.Code, 40);

        NotEmpty(x => x.Slug);
        MaximumLength(x => x.Slug, 120);

        MaximumLength(x => x.Subtitle, 250);
        MaximumLength(x => x.SeriesName, 120);
        MaximumLength(x => x.LinkedCourseLabel, 200);

        RuleFor(x => x.Category)
            .Must(v => ContestStatusRules.ValidCategories.Contains(v))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("Invalid contest category.");

        RuleFor(x => x.Scope)
            .Must(v => ContestStatusRules.ValidScopes.Contains(v))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("Invalid contest scope.");

        RuleFor(x => x.Status)
            .Must(v => string.Equals(v, "draft", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(v, "upcoming", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(v, "live", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("New contests can only be created as draft, upcoming, or live.");

        RuleFor(x => x.ScoringModel)
            .Must(v => ContestStatusRules.ValidScoringModels.Contains(v))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("Invalid scoring model.");

        RuleFor(x => x.ScoringStyle)
            .Must(v => ContestStatusRules.ValidScoringStyles.Contains(v))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("Invalid scoring style.");

        RuleFor(x => x.DurationMinutes)
            .InclusiveBetween(5, 1440)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.EndAtUtc)
            .Must((cmd, end) => !end.HasValue || end.Value > cmd.StartAtUtc)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("End time must be after start time.");

        RuleForEach(x => x.Problems).ChildRules(problem =>
        {
            problem.RuleFor(p => p.Code).NotEmpty().MaximumLength(20);
            problem.RuleFor(p => p.Title).NotEmpty().MaximumLength(200);
            problem.RuleFor(p => p.Points).GreaterThanOrEqualTo(0);
            problem.RuleFor(p => p.TestCasesCount).GreaterThanOrEqualTo(0);
            problem.RuleFor(p => p.HiddenCasesCount).GreaterThanOrEqualTo(0);
        });
    }
}
