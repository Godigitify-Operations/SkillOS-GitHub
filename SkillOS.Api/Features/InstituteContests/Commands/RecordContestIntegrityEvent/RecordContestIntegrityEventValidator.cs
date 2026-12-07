using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteContests.Commands.RecordContestIntegrityEvent;

public sealed class RecordContestIntegrityEventValidator : LocalizedValidatorBase<RecordContestIntegrityEventCommand>
{
    public RecordContestIntegrityEventValidator()
    {
        NotEmpty(x => x.Slug);
        NotEmpty(x => x.Signal);
        MaximumLength(x => x.Signal, 200);
        MaximumLength(x => x.Severity, 40);
        MaximumLength(x => x.Detail, 1000);
    }
}
