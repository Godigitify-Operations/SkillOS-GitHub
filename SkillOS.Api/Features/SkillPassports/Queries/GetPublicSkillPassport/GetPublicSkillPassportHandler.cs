using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed class GetPublicSkillPassportHandler : IRequestHandler<GetPublicSkillPassportQuery, ErrorOr<SkillPassportResponse>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly ApplicationDbContext _db;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _appConfig;

    public GetPublicSkillPassportHandler(
        ISkillPassportRepository passportRepository,
        ApplicationDbContext db,
        IStringLocalizer localizer,
        AppConfiguration appConfig)
    {
        _passportRepository = passportRepository;
        _db = db;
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

        var response = SkillPassportMapper.ToResponse(passport, SkillPassportMapper.ResolveShareBaseUrl(_appConfig));
        await SkillPassportContestEnricher.EnrichAsync(_db, passport.UserId, response, cancellationToken);
        return response;
    }
}
