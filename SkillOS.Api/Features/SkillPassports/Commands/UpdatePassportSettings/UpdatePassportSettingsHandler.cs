using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.UpdatePassportSettings;

public sealed class UpdatePassportSettingsHandler : IRequestHandler<UpdatePassportSettingsCommand, ErrorOr<SkillPassportResponse>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _appConfig;

    public UpdatePassportSettingsHandler(
        ISkillPassportRepository passportRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        AppConfiguration appConfig)
    {
        _passportRepository = passportRepository;
        _userContext = userContext;
        _localizer = localizer;
        _appConfig = appConfig;
    }

    public async Task<ErrorOr<SkillPassportResponse>> Handle(
        UpdatePassportSettingsCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var passport = await _passportRepository.GetByUserIdAsync(userId, cancellationToken);
        if (passport == null)
        {
            return Error.NotFound(ErrorCodes.SkillPassport.NotFound, _localizer[ErrorCodes.SkillPassport.NotFound]);
        }

        if (!string.IsNullOrWhiteSpace(request.PublicHandle))
        {
            var normalizedHandle = request.PublicHandle.Trim().ToLowerInvariant();
            if (!normalizedHandle.Equals(passport.PublicHandle, StringComparison.OrdinalIgnoreCase) &&
                await _passportRepository.HandleExistsAsync(normalizedHandle, passport.Id, cancellationToken))
            {
                return Error.Conflict(ErrorCodes.SkillPassport.HandleAlreadyExists, _localizer[ErrorCodes.SkillPassport.HandleAlreadyExists]);
            }
        }

        passport.UpdateSettings(request.PublicHandle, request.TitleBadge, request.IsPublic);
        await _passportRepository.UpdateAsync(passport, cancellationToken);

        var fullPassport = await _passportRepository.GetFullByUserIdAsync(userId, trackChanges: false, cancellationToken);
        return SkillPassportMapper.ToResponse(fullPassport!, SkillPassportMapper.ResolveShareBaseUrl(_appConfig));
    }
}
