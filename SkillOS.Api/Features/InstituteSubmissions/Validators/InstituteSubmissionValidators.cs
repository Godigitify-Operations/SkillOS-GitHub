using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Validators;

public sealed class GradeSubmissionCommandValidator : LocalizedValidatorBase<GradeSubmissionCommand>
{
    public GradeSubmissionCommandValidator()
    {
        NotEmpty(x => x.SubmissionId);

        RuleFor(x => x.Score)
            .GreaterThanOrEqualTo(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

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

        MaximumLength(x => x.Search, 200);
    }
}
