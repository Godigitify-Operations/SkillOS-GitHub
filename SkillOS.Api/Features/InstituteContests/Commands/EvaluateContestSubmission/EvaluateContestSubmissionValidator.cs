using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.EvaluateContestSubmission;

public sealed class EvaluateContestSubmissionValidator : LocalizedValidatorBase<EvaluateContestSubmissionCommand>
{
    private static readonly HashSet<string> AllowedVerdicts = new(StringComparer.OrdinalIgnoreCase)
    {
        "Accepted",
        "Partial",
        "Wrong Answer",
        "Time Limit Exceeded",
    };

    public EvaluateContestSubmissionValidator()
    {
        NotEmpty(x => x.Slug);

        RuleFor(x => x.SubmissionId)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required);

        RuleFor(x => x.Verdict)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .Must(v => !string.IsNullOrWhiteSpace(v) && AllowedVerdicts.Contains(v.Trim()))
            .WithErrorCode(ErrorCodes.Contest.InvalidVerdict);

        RuleFor(x => x.Score)
            .GreaterThanOrEqualTo(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.RuntimeMs)
            .GreaterThanOrEqualTo(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
