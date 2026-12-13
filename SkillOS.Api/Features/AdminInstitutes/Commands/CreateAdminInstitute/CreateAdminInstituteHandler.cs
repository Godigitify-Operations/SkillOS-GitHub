using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Notifications.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.CreateAdminInstitute;

/// <summary>
/// Creates the institute and invites its admins in one transaction: if any admin can't be invited
/// (their account belongs to another institute), nothing is created and the form can be corrected.
/// </summary>
public sealed class CreateAdminInstituteHandler
    : IRequestHandler<CreateAdminInstituteCommand, ErrorOr<CreateAdminInstituteResultDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly UserContext _userContext;
    private readonly AppConfiguration _configuration;
    private readonly INotificationTemplateService _templates;
    private readonly IEmailSender _emailSender;
    private readonly ILogger<CreateAdminInstituteHandler> _logger;
    private readonly IStringLocalizer _localizer;

    public CreateAdminInstituteHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        UserContext userContext,
        AppConfiguration configuration,
        INotificationTemplateService templates,
        IEmailSender emailSender,
        ILogger<CreateAdminInstituteHandler> logger,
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

    public async Task<ErrorOr<CreateAdminInstituteResultDto>> Handle(
        CreateAdminInstituteCommand request,
        CancellationToken cancellationToken)
    {
        if (await InstituteHelper.CodeTakenAsync(_universities, request.Code, null, cancellationToken))
        {
            return Error.Conflict(ErrorCodes.Institute.CodeAlreadyExists, _localizer[ErrorCodes.Institute.CodeAlreadyExists]);
        }

        var university = new University
        {
            Id = Guid.CreateVersion7(),
            Name = request.Name.Trim(),
            ShortName = InstituteHelper.Optional(request.ShortName),
            Code = InstituteHelper.NormalizeCode(request.Code),
            Slug = await InstituteHelper.UniqueSlugAsync(_universities, request.Name, cancellationToken),
            ShortDescription = string.Empty,
            Country = request.Country.Trim(),
            Region = request.State.Trim(),
            City = request.City.Trim(),
            Aliases = InstituteHelper.NormalizeAliases(request.Aliases),
            LogoUrl = InstituteHelper.Optional(request.LogoUrl),
            UniversityType = UniversityType.Institute,
            // Onboarded by the platform owner, so there is nothing left to review. Not published: the
            // public catalogue is a separate decision.
            Status = UniversityStatus.Approved,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };

        var staged = new List<InstituteAdminInviteHelper.Staged>();

        await using var tx = await _universities.BeginTransactionAsync(cancellationToken);
        try
        {
            await _universities.AddAsync(university, cancellationToken);

            foreach (var admin in request.Admins)
            {
                var result = await InstituteAdminInviteHelper.StageAsync(
                    university, admin, request.PersonalNote, request.ExpiresInDays, _userContext.UserId,
                    _users, _invitations, _configuration, _localizer, cancellationToken);

                if (result.IsError)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return result.Errors;
                }

                staged.Add(result.Value);
            }

            await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        var invitations = await InstituteAdminInviteHelper.SendEmailsAsync(staged, _templates, _emailSender, _logger);

        return new CreateAdminInstituteResultDto(
            university.Id,
            university.Name,
            university.LogoUrl,
            invitations);
    }
}
