using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Cohorts.Commands.DeleteCohort;

public class DeleteCohortValidator : LocalizedValidatorBase<DeleteCohortCommand>
{
    public DeleteCohortValidator()
    {
        NotEmpty(x => x.Id);
    }
}
