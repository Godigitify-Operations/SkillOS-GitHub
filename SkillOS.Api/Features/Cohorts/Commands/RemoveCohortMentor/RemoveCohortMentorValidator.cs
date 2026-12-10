using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Cohorts.Commands.RemoveCohortMentor;

public class RemoveCohortMentorValidator : LocalizedValidatorBase<RemoveCohortMentorCommand>
{
    public RemoveCohortMentorValidator()
    {
        NotEmpty(x => x.CohortId);
        NotEmpty(x => x.MentorId);
    }
}
