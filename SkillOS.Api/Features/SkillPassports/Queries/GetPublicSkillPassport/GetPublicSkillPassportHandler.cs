using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed class GetPublicSkillPassportHandler : IRequestHandler<GetPublicSkillPassportQuery, ErrorOr<SkillPassportResponse>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _appConfig;

    public GetPublicSkillPassportHandler(
        ISkillPassportRepository passportRepository,
        IStringLocalizer localizer,
        AppConfiguration appConfig)
    {
        _passportRepository = passportRepository;
        _localizer = localizer;
        _appConfig = appConfig;
    }

    public async Task<ErrorOr<SkillPassportResponse>> Handle(
        GetPublicSkillPassportQuery request,
        CancellationToken cancellationToken)
    {
        var passport = await _passportRepository.GetPublicByHandleAsync(request.Handle, cancellationToken);
        if (passport == null)
        {
            return Error.NotFound(ErrorCodes.SkillPassport.NotFound, _localizer[ErrorCodes.SkillPassport.NotFound]);
        }

        if (!passport.IsPublic)
        {
            return Error.Forbidden(ErrorCodes.SkillPassport.PrivateProfile, _localizer[ErrorCodes.SkillPassport.PrivateProfile]);
        }

        return SkillPassportMapper.ToResponse(passport, SkillPassportMapper.ResolveShareBaseUrl(_appConfig));
    }
}
