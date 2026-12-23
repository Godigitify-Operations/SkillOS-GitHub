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
        NotEmpty(x => x.CompetencyTier);
        MaximumLength(x => x.CompetencyTier, 30);
        NotEmpty(x => x.SessionType);
        MaximumLength(x => x.SessionType, 60);

        RuleFor(x => x.Category)
            .Must(v => ContestStatusRules.ValidCategories.Contains(v))
            .WithErrorCode(ErrorCodes.Contest.InvalidCategory);

        RuleFor(x => x.Scope)
            .Must(v => ContestStatusRules.ValidScopes.Contains(v))
            .WithErrorCode(ErrorCodes.Contest.InvalidScope);

        RuleFor(x => x.Status)
            .Must(v => string.Equals(v, "draft", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(v, "upcoming", StringComparison.OrdinalIgnoreCase)
                    || string.Equals(v, "live", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Contest.InvalidCreateStatus);

        RuleFor(x => x.ScoringModel)
            .Must(v => ContestStatusRules.ValidScoringModels.Contains(v))
            .WithErrorCode(ErrorCodes.Contest.InvalidScoringModel);

        RuleFor(x => x.ScoringStyle)
            .Must(v => ContestStatusRules.ValidScoringStyles.Contains(v))
            .WithErrorCode(ErrorCodes.Contest.InvalidScoringStyle);

        RuleFor(x => x.DurationMinutes)
            .InclusiveBetween(1, 1440)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.CohortIds).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.Domains).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.Environments).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.Languages)
            .NotNull().WithErrorCode(ErrorCodes.Validation.Required)
            .Must(langs => langs is null || langs.All(l => !string.IsNullOrWhiteSpace(l) && ContestStarterTemplates.FunctionRunnerLanguages.Contains(l.Trim().ToLowerInvariant())))
            .WithMessage("One or more selected programming languages are not supported.");
        RuleFor(x => x.Problems).NotNull().WithErrorCode(ErrorCodes.Validation.Required);

        RuleFor(x => x.EndAtUtc)
            .Must((cmd, end) =>
            {
                if (!end.HasValue) return true;
                var effectiveStart = cmd.StartAtUtc == default ? DateTime.UtcNow : ContestStatusRules.NormalizeUtc(cmd.StartAtUtc);
                var normalizedEnd = ContestStatusRules.NormalizeUtc(end.Value);
                return normalizedEnd > effectiveStart
                    && (normalizedEnd - effectiveStart).TotalMinutes >= cmd.DurationMinutes;
            })
            .WithErrorCode(ErrorCodes.Contest.EndBeforeStart);

        RuleForEach(x => x.Problems).ChildRules(problem =>
        {
            problem.RuleFor(p => p.Code).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required).MaximumLength(20).WithErrorCode(ErrorCodes.Validation.MaxLength);
            problem.RuleFor(p => p.Title).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required).MaximumLength(200).WithErrorCode(ErrorCodes.Validation.MaxLength);
            problem.RuleFor(p => p.Description)
                .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .Must(d => !string.IsNullOrWhiteSpace(System.Text.RegularExpressions.Regex.Replace(d ?? string.Empty, "<[^>]*>", " ")))
                .WithErrorCode(ErrorCodes.Validation.Required)
                .WithMessage("Problem description is required.")
                .MaximumLength(16384).WithErrorCode(ErrorCodes.Validation.MaxLength);
            problem.RuleFor(p => p.Difficulty).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required).MaximumLength(20).WithErrorCode(ErrorCodes.Validation.MaxLength);
            problem.RuleFor(p => p.Points).GreaterThanOrEqualTo(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
            problem.RuleFor(p => p.TestCasesCount).GreaterThanOrEqualTo(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
            problem.RuleFor(p => p.HiddenCasesCount).GreaterThanOrEqualTo(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
            problem.RuleFor(p => p.SetupSql)
                .MaximumLength(ContestStatusRules.MaxTestCaseSetupSqlLength)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);
            problem.RuleFor(p => p.RunnerTemplateOverrides)
                .Must(templates => templates is null || templates.All(template =>
                    !string.IsNullOrWhiteSpace(template.Key)
                    && template.Value is not null
                    && template.Value.Length <= 131072
                    && template.Value.Contains(ContestStarterTemplates.LearnerCodePlaceholder, StringComparison.Ordinal)))
                .WithMessage("Each runner template must be 131,072 characters or fewer and include {{USER_CODE}}.");
            problem.RuleFor(p => p.FunctionSignature)
                .Must(sig => sig is null || (
                    !string.IsNullOrWhiteSpace(sig.FunctionName)
                    && sig.FunctionName.Length <= 64
                    && ContestStarterTemplates.IsValidFunctionIdentifier(sig.FunctionName)
                    && ContestStarterTemplates.IsValidReturnType(sig.ReturnType)
                    && (sig.Parameters is null || (sig.Parameters.Count <= 16 && sig.Parameters.All(param => param is not null
                        && !string.IsNullOrWhiteSpace(param.Name)
                        && param.Name.Length <= 64
                        && ContestStarterTemplates.IsValidFunctionIdentifier(param.Name)
                        && ContestStarterTemplates.IsValidParamType(param.Type))))))
                .WithMessage("Function signature must specify a valid function name, return type, and up to 16 typed parameters.");
            problem.RuleFor(p => p.TestCases)
                .Must(testCases => testCases is null || testCases.Count <= ContestStatusRules.MaxTestCasesPerProblem)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            problem.RuleFor(p => p.TestCases)
                .Must(testCases => testCases is null || (testCases.All(tc => tc is not null)
                    && testCases.Sum(tc => (long)tc.PointsWeight) <= ContestStatusRules.MaxTotalTestCasePoints))
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            problem.RuleForEach(p => p.TestCases).ChildRules(testCase =>
            {
                testCase.RuleFor(tc => tc.Title)
                    .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                    .MaximumLength(200).WithErrorCode(ErrorCodes.Validation.MaxLength);
                testCase.RuleFor(tc => tc.Input)
                    .MaximumLength(ContestStatusRules.MaxTestCaseTextLength)
                    .WithErrorCode(ErrorCodes.Validation.MaxLength);
                testCase.RuleFor(tc => tc.ExpectedOutput)
                    .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                    .Must(s => !string.IsNullOrWhiteSpace(s))
                    .WithErrorCode(ErrorCodes.Validation.Required)
                    .WithMessage("Expected output is required for each test case.")
                    .MaximumLength(ContestStatusRules.MaxTestCaseTextLength)
                    .WithErrorCode(ErrorCodes.Validation.MaxLength);
                testCase.RuleFor(tc => tc.PointsWeight)
                    .InclusiveBetween(0, ContestStatusRules.MaxTotalTestCasePoints)
                    .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            });
        });

        RuleForEach(x => x.Problems)
            .Must((command, problem) =>
                ContestStarterTemplates.RunnerOverridesMatchLanguages(
                    problem.RunnerTemplateOverrides, command.Languages, command.Category)
                && ContestStarterTemplates.CanRunFunctionProblem(
                    problem.FunctionSignature, command.Languages, command.Category, problem.RunnerTemplateOverrides))
            .WithMessage("Function-based problems support Python, C++, Java, Go, JavaScript, and TypeScript only; runner overrides must match enabled languages.");

        RuleFor(x => x.Problems)
            .Must((command, problems) =>
                string.Equals(command.Status, "draft", StringComparison.OrdinalIgnoreCase)
                || (problems is not null && problems.All(problem => problem.TestCases is { Count: > 0 })))
            .WithErrorCode(ErrorCodes.Validation.Required);
    }
}
