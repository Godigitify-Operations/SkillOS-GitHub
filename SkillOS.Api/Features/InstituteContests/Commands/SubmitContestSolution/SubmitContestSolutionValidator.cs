using FluentValidation;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.SubmitContestSolution;

public sealed class SubmitContestSolutionValidator : LocalizedValidatorBase<SubmitContestSolutionCommand>
{
    public SubmitContestSolutionValidator()
    {
        NotEmpty(x => x.Slug);
        NotEmpty(x => x.ProblemCode);
        MaximumLength(x => x.ProblemCode, 20);
        NotEmpty(x => x.Language);
        MaximumLength(x => x.Language, 40);
        NotEmpty(x => x.SourceCode);

        RuleFor(x => x.SourceCode)
            .Must(code => code == null || code.Length <= ContestStatusRules.MaxSourceCodeLength)
            .WithErrorCode(ErrorCodes.Contest.SourceTooLarge);
    }
}
