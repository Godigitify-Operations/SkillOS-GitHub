using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Users.Queries.GetUserById;

public class GetUserByIdHandler : IRequestHandler<GetUserByIdQuery, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<GetUserByIdHandler> _logger;

    public GetUserByIdHandler(
        IUserRepository userRepository,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        ILogger<GetUserByIdHandler> logger)
    {
        _userRepository = userRepository;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<UserResponse>> Handle(GetUserByIdQuery request, CancellationToken cancellationToken)
    {
        var user = await _userRepository.Get()
            .Where(u => u.Id == request.Id)
            .ProjectToType<UserResponse>()
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, request.Id]);

        ProfileImageHelper.ResolveUrl(user, _blobStorage, _privateContainer);
        return user;
    }
}
