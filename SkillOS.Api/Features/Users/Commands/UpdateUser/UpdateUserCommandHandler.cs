using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Users.Commands.UpdateUser;

public class UpdateUserCommandHandler : IRequestHandler<UpdateUserCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly IRoleRepository _roleRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<UpdateUserCommandHandler> _logger;

    public UpdateUserCommandHandler(
        IUserRepository userRepository,
        IRoleRepository roleRepository,
        IStringLocalizer localizer,
        ILogger<UpdateUserCommandHandler> logger)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _localizer      = localizer;
        _logger         = logger;
    }

    public async Task<ErrorOr<bool>> Handle(UpdateUserCommand request, CancellationToken cancellationToken)
    {
        var user = await _userRepository.Get()
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Id == request.Id, cancellationToken);

        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, request.Id]);

        if (await _userRepository.ExistsAsync(u => u.UserName == request.UserName && u.Id != request.Id, cancellationToken))
            return Error.Conflict(ErrorCodes.User.UserNameAlreadyExists, _localizer[ErrorCodes.User.UserNameAlreadyExists, request.UserName]);

        if (!string.IsNullOrWhiteSpace(request.Email) &&
            await _userRepository.ExistsAsync(u => u.Email == request.Email && u.Id != request.Id, cancellationToken))
            return Error.Conflict(ErrorCodes.User.EmailAlreadyExists, _localizer[ErrorCodes.User.EmailAlreadyExists, request.Email!]);

        var requestedRoleIds = request.RoleIds.Distinct().ToList();
        foreach (var roleId in requestedRoleIds)
        {
            if (!await _roleRepository.ExistsAsync(r => r.Id == roleId, cancellationToken))
                return Error.NotFound(ErrorCodes.Role.NotFound, _localizer[ErrorCodes.Role.NotFound, roleId]);
        }

        user.UserName     = request.UserName;
        user.Email        = request.Email;
        user.Phone        = request.Phone;
        user.LanguageCode = request.LanguageCode ?? user.LanguageCode;

        // Reconcile the role set: soft-delete the ones dropped, add the ones new.
        var existingRoleIds = user.UserRoles.Where(ur => !ur.IsDeleted).Select(ur => ur.RoleId).ToList();

        foreach (var userRole in user.UserRoles.Where(ur => !ur.IsDeleted && !requestedRoleIds.Contains(ur.RoleId)))
            userRole.IsDeleted = true;

        foreach (var roleId in requestedRoleIds.Except(existingRoleIds))
            user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = roleId });

        await _userRepository.UpdateAsync(user, cancellationToken);

        _logger.LogInformation("UpdateUserCommandHandler:Handle: Updated user {UserId}", user.Id);
        return true;
    }
}
