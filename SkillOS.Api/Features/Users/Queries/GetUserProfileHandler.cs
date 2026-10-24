using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.Users.Queries;

public class GetUserProfileHandler : IRequestHandler<GetUserProfileQuery, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<GetUserProfileHandler> _logger;

    public GetUserProfileHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<GetUserProfileHandler> logger)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<UserResponse>> Handle(GetUserProfileQuery request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);

        var user = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);

        return user;
    }
}
