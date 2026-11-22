using SkillOS.Services.Errors;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Users.Commands.UpdateUserStatus;

public class UpdateUserStatusHandler : IRequestHandler<UpdateUserStatusCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<UpdateUserStatusHandler> _logger;

    public UpdateUserStatusHandler(IUserRepository userRepository, IStringLocalizer localizer, ILogger<UpdateUserStatusHandler> logger)
    {
        _userRepository = userRepository;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<bool>> Handle(UpdateUserStatusCommand request, CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByIdAsync(request.Id, cancellationToken);
        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, request.Id]);

        if (request.IsActive)
            user.Enable();
        else
            user.Disable();

        await _userRepository.UpdateAsync(user, cancellationToken);
        return true;
    }
}
