using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.InviteInstituteAdmin;

public sealed class InviteInstituteAdminHandler
    : IRequestHandler<InviteInstituteAdminCommand, ErrorOr<InstituteAdminInviteResultDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly UserContext _userContext;
    private readonly AppConfiguration _configuration;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IStringLocalizer _localizer;

    public InviteInstituteAdminHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        UserContext userContext,
        AppConfiguration configuration,
        IServiceScopeFactory scopeFactory,
        IStringLocalizer localizer)
    {
        _universities = universities;
        _users = users;
        _invitations = invitations;
        _userContext = userContext;
        _configuration = configuration;
        _scopeFactory = scopeFactory;
        _localizer = localizer;
    }

    public async Task<ErrorOr<InstituteAdminInviteResultDto>> Handle(
        InviteInstituteAdminCommand request,
        CancellationToken cancellationToken)
    {
        var university = await _universities.Get()
            .FirstOrDefaultAsync(u => u.Id == request.Id && !u.IsDeleted, cancellationToken);

        if (university is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        InstituteAdminInviteHelper.Staged staged;
        await using var tx = await _invitations.BeginTransactionAsync(cancellationToken);
        try
        {
            var result = await InstituteAdminInviteHelper.StageAsync(
                university,
                new InstituteAdminInviteInputDto { FullName = request.FullName, Email = request.Email, Phone = request.Phone },
                request.PersonalNote, request.ExpiresInDays, _userContext.UserId,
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

        InstituteAdminInviteHelper.DispatchEmails(_scopeFactory, [staged.Email]);
        return staged.Result;
    }
}
