using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.InviteAdminLearners;

public class InviteAdminLearnersValidator : LocalizedValidatorBase<InviteAdminLearnersCommand>
{
    public InviteAdminLearnersValidator()
    {
        RuleFor(x => x.UniversityId)
            .Must(id => !id.HasValue || id.Value != Guid.Empty)
            .WithErrorCode(ErrorCodes.Validation.InvalidGuid);

        MaximumLength(x => x.BatchName, 200);

        RuleFor(x => x.Students)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .Must(s => s == null || s.Count <= 500)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
