using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.ResendInstituteAdminInvitation;

/// <summary>
/// Sends a pending (or lapsed) invitation again with a fresh token and expiry. The old link stops
/// working, because its token hash is overwritten.
/// </summary>
public sealed class ResendInstituteAdminInvitationHandler
    : IRequestHandler<ResendInstituteAdminInvitationCommand, ErrorOr<InstituteAdminInviteResultDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly UserContext _userContext;
    private readonly AppConfiguration _configuration;
    private readonly INotificationTemplateService _templates;
    private readonly IEmailSender _emailSender;
    private readonly ILogger<ResendInstituteAdminInvitationHandler> _logger;
    private readonly IStringLocalizer _localizer;

    public ResendInstituteAdminInvitationHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        UserContext userContext,
        AppConfiguration configuration,
        INotificationTemplateService templates,
        IEmailSender emailSender,
        ILogger<ResendInstituteAdminInvitationHandler> logger,
        IStringLocalizer localizer)
    {
        _universities = universities;
        _users = users;
        _invitations = invitations;
        _userContext = userContext;
        _configuration = configuration;
        _templates = templates;
        _emailSender = emailSender;
        _logger = logger;
        _localizer = localizer;
    }

    public async Task<ErrorOr<InstituteAdminInviteResultDto>> Handle(
        ResendInstituteAdminInvitationCommand request,
        CancellationToken cancellationToken)
    {
        var invitation = await _invitations.Get()
            .Include(i => i.University)
            .FirstOrDefaultAsync(i => i.Id == request.InvitationId && i.UniversityId == request.Id, cancellationToken);

        if (invitation?.University is null || invitation.University.IsDeleted)
        {
            return Error.NotFound(ErrorCodes.Institute.InviteNotFound, _localizer[ErrorCodes.Institute.InviteNotFound]);
        }

        if (invitation.Status != InvitationStatus.Pending)
        {
            return Error.Conflict(ErrorCodes.Institute.InvitationNotPending, _localizer[ErrorCodes.Institute.InvitationNotPending]);
        }

        InstituteAdminInviteHelper.Staged staged;
        await using var tx = await _invitations.BeginTransactionAsync(cancellationToken);
        try
        {
            // Staging finds this pending row by institute + email and refreshes it in place.
            var result = await InstituteAdminInviteHelper.StageAsync(
                invitation.University,
                new InstituteAdminInviteInputDto { FullName = invitation.FullName, Email = invitation.Email, Phone = invitation.Phone },
                invitation.PersonalNote, request.ExpiresInDays, _userContext.UserId,
                _users, _invitations, _configuration, _localizer, cancellationToken);

            if (result.IsError)
            {
                await tx.RollbackAsync(cancellationToken);
                return result.Errors;
            }

            staged = result.Value;
            await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        var results = await InstituteAdminInviteHelper.SendEmailsAsync([staged], _templates, _emailSender, _logger);
        return results[0];
    }
}
