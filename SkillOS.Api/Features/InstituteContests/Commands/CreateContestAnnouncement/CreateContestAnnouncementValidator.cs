using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateContestAnnouncement;

public sealed class CreateContestAnnouncementValidator : LocalizedValidatorBase<CreateContestAnnouncementCommand>
{
    public CreateContestAnnouncementValidator()
    {
        NotEmpty(x => x.Slug);
        NotEmpty(x => x.Message);
        MaximumLength(x => x.Message, 1000);
    }
}
