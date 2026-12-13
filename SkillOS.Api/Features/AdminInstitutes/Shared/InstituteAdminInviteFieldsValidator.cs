using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>One admin to invite: each entry of the create form's list, and the invite dialog.</summary>
public interface IInstituteAdminInviteFields
{
    string FullName { get; }
    string Email { get; }
    string? Phone { get; }
}

/// <summary>The rules for <see cref="IInstituteAdminInviteFields"/>, shared by create and invite.</summary>
public class InstituteAdminInviteFieldsValidator : LocalizedValidatorBase<IInstituteAdminInviteFields>
{
    public InstituteAdminInviteFieldsValidator()
    {
        NotEmpty(x => x.FullName);
        MaximumLength(x => x.FullName, 250);
        NotEmpty(x => x.Email);
        MaximumLength(x => x.Email, 255);
        EmailAddress(x => x.Email);
        MaximumLength(x => x.Phone, 50);
    }
}
