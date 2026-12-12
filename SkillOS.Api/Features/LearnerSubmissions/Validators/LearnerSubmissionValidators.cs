using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.LearnerSubmissions.Validators;

public sealed class SubmitLabCommandValidator : LocalizedValidatorBase<SubmitLabCommand>
{
    public SubmitLabCommandValidator()
    {
        NotEmpty(x => x.WorkItemId);
        MaximumLength(x => x.Language, 50);
        MaximumLength(x => x.SourceCode, 200_000);
        MaximumLength(x => x.FileName, 260);
        MaximumLength(x => x.ExternalUrl, 2000);
    }
}

public sealed class SubmitAssignmentCommandValidator : LocalizedValidatorBase<SubmitAssignmentCommand>
{
    public SubmitAssignmentCommandValidator()
    {
        NotEmpty(x => x.WorkItemId);
        MaximumLength(x => x.FileName, 260);
        MaximumLength(x => x.ExternalUrl, 2000);
    }
}
