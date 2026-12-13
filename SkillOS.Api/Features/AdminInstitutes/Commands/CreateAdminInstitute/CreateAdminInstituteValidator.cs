using FluentValidation;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.CreateAdminInstitute;

public class CreateAdminInstituteValidator : LocalizedValidatorBase<CreateAdminInstituteCommand>
{
    public const int MaxAdmins = 5;

    public CreateAdminInstituteValidator()
    {
        Include(new InstituteFieldsValidator());
        Include(new InstituteAdminInviteCommandBaseValidator());

        RuleFor(x => x.Admins.Count).LessThanOrEqualTo(MaxAdmins).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.Admins).SetValidator(new InstituteAdminInviteFieldsValidator());
        RuleFor(x => x.Admins)
            .Must(admins => admins.Select(a => a.Email.Trim().ToLowerInvariant()).Distinct().Count() == admins.Count)
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);
    }
}
