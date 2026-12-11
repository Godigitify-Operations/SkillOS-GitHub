using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMe;

public sealed class UpdateMeHandler : IRequestHandler<UpdateMeCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateMeHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<UserResponse>> Handle(
        UpdateMeCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .Include(u => u.Learner)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        var first = request.FirstName?.Trim();
        var last = request.LastName?.Trim();
        var phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
        var location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim();
        var state = string.IsNullOrWhiteSpace(request.State) ? null : request.State.Trim();

        if (first != null && first.Length > 100)
        {
            return Error.Validation(ErrorCodes.Validation.MaxLength, "First name is too long.");
        }

        if (last != null && last.Length > 100)
        {
            return Error.Validation(ErrorCodes.Validation.MaxLength, "Last name is too long.");
        }

        if (phone != null && phone.Length > 30)
        {
            return Error.Validation(ErrorCodes.Validation.MaxLength, "Phone number is too long.");
        }

        if (location != null && location.Length > 150)
        {
            return Error.Validation(ErrorCodes.Validation.MaxLength, "City/Location is too long.");
        }

        if (state != null && state.Length > 150)
        {
            return Error.Validation(ErrorCodes.Validation.MaxLength, "State is too long.");
        }

        user.Phone = phone;

        if (user.Learner != null)
        {
            user.Learner.FirstName = string.IsNullOrWhiteSpace(first) ? null : first;
            user.Learner.LastName = string.IsNullOrWhiteSpace(last) ? null : last;
            user.Learner.FullName = $"{first} {last}".Trim();
            user.Learner.Location = location;
            user.Learner.State = state;
        }

        await _userRepository.SaveChangesAsync(cancellationToken);

        var updated = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(cancellationToken);

        ProfileImageHelper.ResolveUrl(updated, _blobStorage, _privateContainer);
        return updated;
    }
}
