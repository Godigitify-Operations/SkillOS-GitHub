using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.LearnerCourses.Validators;

public sealed class SaveCourseAnnouncementValidator : LocalizedValidatorBase<SaveCourseAnnouncement>
{
    public SaveCourseAnnouncementValidator()
    {
        NotEmpty(x => x.ProgrammeCourseId);
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 200);
        NotEmpty(x => x.Body);
        MaximumLength(x => x.Body, 20000);
    }
}
