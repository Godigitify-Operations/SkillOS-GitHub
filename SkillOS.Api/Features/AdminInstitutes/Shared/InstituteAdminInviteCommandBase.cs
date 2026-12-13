namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>
/// Shared by create and invite. Who to invite comes per admin; the note and the expiry are per send.
/// </summary>
public abstract class InstituteAdminInviteCommandBase
{
    public string? PersonalNote { get; set; }
    public int ExpiresInDays { get; set; } = InstituteAdminInviteHelper.DefaultExpiryDays;
}
