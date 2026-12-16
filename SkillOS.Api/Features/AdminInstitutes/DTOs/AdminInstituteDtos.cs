using SkillOS.Api.Features.AdminInstitutes.Shared;

namespace SkillOS.Api.Features.AdminInstitutes.DTOs;

public sealed record AdminInstituteRowDto(
    Guid Id,
    string Name,
    string City,
    string? LogoUrl,
    // UniversityStatus member name.
    string Status,
    int StudentsCount,
    int ProgrammesCount,
    DateTime CreatedAt);

public sealed record AdminInstitutesSummaryDto(
    int Total,
    int AddedThisMonth,
    IReadOnlyList<AdminInstituteRowDto> Recent);


/// <summary>One row of the super admin's Institutes list.</summary>
public sealed record AdminInstituteListItemDto(
    Guid Id,
    string Name,
    string? ShortName,
    string? Code,
    string City,
    string? State,
    string Country,
    string? LogoUrl,
    int ActiveAdmins,
    int PendingInvites,
    int StudentsCount,
    DateTime CreatedAt);

public sealed record AdminInstitutesStatsDto(
    int TotalInstitutes,
    int ActiveAdmins,
    int PendingInvites,
    /// <summary>Pending invites that lapse within the next seven days.</summary>
    int InvitesExpiringThisWeek);

/// <summary>
/// One person on an institute's Admins tab: an account that holds the InstituteAdmin role for it, or
/// an invitation not yet accepted. <see cref="InvitationId"/> is what resend/revoke act on.
/// </summary>
public sealed record InstituteAdminDto(
    string Key,
    Guid? UserId,
    Guid? InvitationId,
    string FullName,
    string Email,
    string? Phone,
    string Role,
    // Active | Inactive | Pending | Expired
    string Status,
    DateTime? InvitedAt,
    DateTime? ExpiresAt,
    DateTime? AcceptedAt);

public sealed record AdminInstituteDetailDto(
    Guid Id,
    string Name,
    string? ShortName,
    string? Code,
    string Country,
    string? State,
    string City,
    string? Aliases,
    string? LogoUrl,
    int StudentsCount,
    int ProgrammesCount,
    DateTime CreatedAt,
    IReadOnlyList<InstituteAdminDto> Admins);

/// <summary>
/// The outcome of inviting one admin. An email that already has an active SkillOS account is added
/// to the institute straight away (<see cref="AddedToExistingAccount"/>), so it has no activation link.
/// <see cref="EmailSent"/> is false when the email could not be delivered (or email is not configured):
/// the invitation still stands, and its link can be shared by hand or the invite resent.
/// </summary>
public sealed record InstituteAdminInviteResultDto(
    Guid InvitationId,
    string FullName,
    string Email,
    // Pending | Active
    string Status,
    DateTime? ExpiresAt,
    string? ActivationUrl,
    bool AddedToExistingAccount,
    bool EmailSent);

public sealed record CreateAdminInstituteResultDto(
    Guid Id,
    string Name,
    string? LogoUrl,
    IReadOnlyList<InstituteAdminInviteResultDto> Invitations);

public sealed record InstituteLogoUploadDto(string Url);

/// <summary>An admin to invite, as entered on the create form or the invite dialog.</summary>
public sealed class InstituteAdminInviteInputDto : IInstituteAdminInviteFields
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
}
