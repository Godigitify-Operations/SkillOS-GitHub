using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Users.Commands.CreateUser;

public class CreateUserCommandHandler : IRequestHandler<CreateUserCommand, ErrorOr<Guid>>
{
    private readonly IUserRepository _userRepository;
    private readonly IRoleRepository _roleRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CreateUserCommandHandler> _logger;

    public CreateUserCommandHandler(
        IUserRepository userRepository,
        IRoleRepository roleRepository,
        IStringLocalizer localizer,
        ILogger<CreateUserCommandHandler> logger)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _localizer      = localizer;
        _logger         = logger;
    }

    public async Task<ErrorOr<Guid>> Handle(CreateUserCommand request, CancellationToken cancellationToken)
    {
        if (await _userRepository.ExistsAsync(u => u.UserName == request.UserName, cancellationToken))
            return Error.Conflict(ErrorCodes.User.UserNameAlreadyExists, _localizer[ErrorCodes.User.UserNameAlreadyExists, request.UserName]);

        if (!string.IsNullOrWhiteSpace(request.Email) &&
            await _userRepository.ExistsAsync(u => u.Email == request.Email, cancellationToken))
            return Error.Conflict(ErrorCodes.User.EmailAlreadyExists, _localizer[ErrorCodes.User.EmailAlreadyExists, request.Email!]);

        foreach (var roleId in request.RoleIds.Distinct())
        {
            if (!await _roleRepository.ExistsAsync(r => r.Id == roleId, cancellationToken))
                return Error.NotFound(ErrorCodes.Role.NotFound, _localizer[ErrorCodes.Role.NotFound, roleId]);
        }

        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var user = new User
        {
            Id               = Guid.NewGuid(),
            UserName         = request.UserName,
            Email            = request.Email,
            Phone            = request.Phone,
            PasswordHash     = hash,
            PasswordSalt     = salt,
            LanguageCode     = request.LanguageCode ?? LanguageCodes.English,
            IsActive         = true,
        };

        foreach (var roleId in request.RoleIds.Distinct())
            user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = roleId });

        await _userRepository.AddAsync(user, cancellationToken);
        await _userRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("CreateUserCommandHandler:Handle: Created user {UserId}", user.Id);
        return user.Id;
    }
}
