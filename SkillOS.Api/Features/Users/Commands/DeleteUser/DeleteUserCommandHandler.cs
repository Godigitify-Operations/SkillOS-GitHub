using SkillOS.Services.Errors;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Users.Commands.DeleteUser;

public class DeleteUserCommandHandler : IRequestHandler<DeleteUserCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<DeleteUserCommandHandler> _logger;

    public DeleteUserCommandHandler(IUserRepository userRepository, IStringLocalizer localizer, ILogger<DeleteUserCommandHandler> logger)
    {
        _userRepository = userRepository;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<bool>> Handle(DeleteUserCommand request, CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByIdAsync(request.Id, cancellationToken);
        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, request.Id]);

        // Soft delete — the IsDeleted global query filter hides the row from every subsequent read.
        await _userRepository.SoftDeleteAsync(user, cancellationToken);

        _logger.LogInformation("DeleteUserCommandHandler:Handle: Deleted user {UserId}", user.Id);
        return true;
    }
}
