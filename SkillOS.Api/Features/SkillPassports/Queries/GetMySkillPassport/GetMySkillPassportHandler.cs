using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetMySkillPassport;

public sealed class GetMySkillPassportHandler : IRequestHandler<GetMySkillPassportQuery, ErrorOr<SkillPassportResponse>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly ISkillCatalogRepository _catalogRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly ApplicationDbContext _db;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _appConfig;

    public GetMySkillPassportHandler(
        ISkillPassportRepository passportRepository,
        ISkillCatalogRepository catalogRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        ApplicationDbContext db,
        UserContext userContext,
        IStringLocalizer localizer,
        AppConfiguration appConfig)
    {
        _passportRepository = passportRepository;
        _catalogRepository = catalogRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _db = db;
        _userContext = userContext;
        _localizer = localizer;
        _appConfig = appConfig;
    }

    public async Task<ErrorOr<SkillPassportResponse>> Handle(
        GetMySkillPassportQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        // Keep Learner creation in registration/onboarding; only initialize the passport for an existing learner.
        var passport = await SkillPassportInitializer.GetOrCreateForUserAsync(
            _passportRepository,
            _catalogRepository,
            _userRepository,
            _learnerRepository,
            userId,
            createLearnerIfMissing: false,
            cancellationToken);

        if (passport == null)
        {
            return Error.NotFound(ErrorCodes.SkillPassport.NotFound, _localizer[ErrorCodes.SkillPassport.NotFound]);
        }

        var shareBaseUrl = SkillPassportMapper.ResolveShareBaseUrl(_appConfig);
        var response = SkillPassportMapper.ToResponse(passport, shareBaseUrl);
        await SkillPassportContestEnricher.EnrichAsync(_db, userId, response, cancellationToken);
        return response;
    }
}
