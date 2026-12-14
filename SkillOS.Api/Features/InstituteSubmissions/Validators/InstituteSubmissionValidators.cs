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

        RuleFor(x => x.WorkItemType)
            .IsInEnum()
            .When(x => x.WorkItemType.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.SortBy)
            .Must(s => string.IsNullOrWhiteSpace(s) || string.Equals(s, "lastSubmittedAt", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("Unsupported sort field. Only 'lastSubmittedAt' is supported.");

        RuleFor(x => x.SortDirection)
            .Must(d => string.IsNullOrWhiteSpace(d) ||
                       string.Equals(d, "asc", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(d, "desc", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("SortDirection must be 'asc' or 'desc'.");

        RuleFor(x => x.Search)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.StudentSearch)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.WorkItemSearch)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.SubmittedTo)
            .Must((q, to) => !q.SubmittedFrom.HasValue || !to.HasValue || to.Value >= q.SubmittedFrom.Value)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("SubmittedTo must be greater than or equal to SubmittedFrom.");
    }
}

public sealed class GetInstituteSubmissionFiltersQueryValidator : LocalizedValidatorBase<GetInstituteSubmissionFiltersQuery>
{
    public GetInstituteSubmissionFiltersQueryValidator()
    {
        RuleFor(x => x.Kind)
            .Must(k => string.Equals(k, "cohort", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(k, "programmeCourse", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .WithMessage("Kind must be 'cohort' or 'programmeCourse'.");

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
        RuleFor(x => x.WorkItemType)
            .IsInEnum()
            .When(x => x.WorkItemType.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.SortBy)
            .Must(s => string.IsNullOrWhiteSpace(s) || string.Equals(s, "lastSubmittedAt", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.SortDirection)
            .Must(d => string.IsNullOrWhiteSpace(d) ||
                       string.Equals(d, "asc", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(d, "desc", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Search)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.StudentSearch)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.WorkItemSearch)
            .Must(s => s == null || s.Trim().Length <= 200)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.SubmittedTo)
            .Must((q, to) => !q.SubmittedFrom.HasValue || !to.HasValue || to.Value >= q.SubmittedFrom.Value)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("SubmittedTo must be greater than or equal to SubmittedFrom.");
    }
}
