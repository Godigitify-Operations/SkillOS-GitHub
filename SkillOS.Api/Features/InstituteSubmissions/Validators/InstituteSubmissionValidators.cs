using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Validators;

public sealed class GradeSubmissionCommandValidator : LocalizedValidatorBase<GradeSubmissionCommand>
{
    public GradeSubmissionCommandValidator()
    {
        NotEmpty(x => x.SubmissionId);
        NotEmpty(x => x.AttemptId);
        NotEmpty(x => x.ExpectedVersion);

        RuleFor(x => x.ExpectedVersion)
            .Must(v => long.TryParse(v?.Trim(), out _))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("ExpectedVersion must be a valid integer string.");

        RuleFor(x => x.Score)
            .GreaterThanOrEqualTo(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .Must(s => decimal.Round(s, 2) == s)
            .WithErrorCode(ErrorCodes.Submission.InvalidScore)
            .WithMessage("Score can have at most two decimal places.");

        MaximumLength(x => x.FeedbackText, 10000);
    }
}

internal static class InstituteSubmissionQueueValidatorRules
{
    public static void AddQueueFilterRules<T>(
        AbstractValidator<T> validator,
        System.Linq.Expressions.Expression<Func<T, SkillOS.Domain.Enum.SubmissionWorkItemType?>> workItemType,
        System.Linq.Expressions.Expression<Func<T, string?>> sortBy,
        System.Linq.Expressions.Expression<Func<T, string?>> sortDirection,
        System.Linq.Expressions.Expression<Func<T, string?>> search,
        System.Linq.Expressions.Expression<Func<T, string?>> studentSearch,
        System.Linq.Expressions.Expression<Func<T, string?>> workItemSearch,
        Func<T, DateTime?> getSubmittedFrom,
        System.Linq.Expressions.Expression<Func<T, DateTime?>> submittedTo)
    {
        validator.RuleFor(workItemType)
            .IsInEnum()
            .When(x => workItemType.Compile()(x).HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        validator.RuleFor(sortBy)
            .Must(s => string.IsNullOrWhiteSpace(s) || new[] { "lastSubmittedAt", "learnerName", "score" }.Contains(s, StringComparer.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("Unsupported sort field. Use 'lastSubmittedAt', 'learnerName', or 'score'.");

        validator.RuleFor(sortDirection)
            .Must(d => string.IsNullOrWhiteSpace(d) ||
                       string.Equals(d, "asc", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(d, "desc", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("SortDirection must be 'asc' or 'desc'.");

        foreach (var expr in new[] { search, studentSearch, workItemSearch })
        {
            validator.RuleFor(expr)
                .Must(s => s == null || s.Trim().Length <= 200)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
        }

        validator.RuleFor(submittedTo)
            .Must((q, to) => !getSubmittedFrom(q).HasValue || !to.HasValue || to.Value >= getSubmittedFrom(q)!.Value)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("SubmittedTo must be greater than or equal to SubmittedFrom.");
    }
}

public sealed class GetInstituteSubmissionsQueryValidator : LocalizedValidatorBase<GetInstituteSubmissionsQuery>
{
    public GetInstituteSubmissionsQueryValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        InstituteSubmissionQueueValidatorRules.AddQueueFilterRules(
            this,
            x => x.WorkItemType,
            x => x.SortBy,
            x => x.SortDirection,
            x => x.Search,
            x => x.StudentSearch,
            x => x.WorkItemSearch,
            x => x.SubmittedFrom,
            x => x.SubmittedTo);
    }
}

public sealed class GetInstituteSubmissionFiltersQueryValidator : LocalizedValidatorBase<GetInstituteSubmissionFiltersQuery>
{
    public GetInstituteSubmissionFiltersQueryValidator()
    {
        RuleFor(x => x.Kind)
            .Must(k => string.Equals(k, "cohort", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(k, "programmeCourse", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(k, "contest", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("Kind must be 'cohort', 'programmeCourse', or 'contest'.");

        RuleFor(x => x.Page)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Search)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}

public sealed class GetNextInstituteSubmissionQueryValidator : LocalizedValidatorBase<GetNextInstituteSubmissionQuery>
{
    public GetNextInstituteSubmissionQueryValidator()
    {
        InstituteSubmissionQueueValidatorRules.AddQueueFilterRules(
            this,
            x => x.WorkItemType,
            x => x.SortBy,
            x => x.SortDirection,
            x => x.Search,
            x => x.StudentSearch,
            x => x.WorkItemSearch,
            x => x.SubmittedFrom,
            x => x.SubmittedTo);
    }
}
