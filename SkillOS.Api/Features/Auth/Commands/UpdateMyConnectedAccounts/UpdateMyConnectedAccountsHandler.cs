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

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyConnectedAccounts;

public sealed class UpdateMyConnectedAccountsHandler
    : IRequestHandler<UpdateMyConnectedAccountsCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateMyConnectedAccountsHandler(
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
        UpdateMyConnectedAccountsCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        if (!TryNormalizeUrl(request.GitHubUrl, "GitHub URL", out var githubUrl, out var error))
        {
            return error;
        }

        if (!TryNormalizeUrl(request.LinkedInUrl, "LinkedIn URL", out var linkedInUrl, out error))
        {
            return error;
        }

        if (!TryNormalizeUrl(request.PortfolioUrl, "Portfolio URL", out var portfolioUrl, out error))
        {
            return error;
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        user.GitHubUrl = githubUrl;
        user.LinkedInUrl = linkedInUrl;
        user.PortfolioUrl = portfolioUrl;
        user.UpdatedAt = DateTime.UtcNow;
        user.UpdatedBy = userId;

        _userRepository.Update(user);
        await _userRepository.SaveChangesAsync(cancellationToken);

        var updated = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(cancellationToken);

        ProfileImageHelper.ResolveUrl(updated, _blobStorage, _privateContainer);
        return updated;
    }

    private static bool TryNormalizeUrl(
        string? raw,
        string label,
        out string? normalized,
        out Error error)
    {
        normalized = string.IsNullOrWhiteSpace(raw) ? null : raw.Trim();
        if (normalized is null)
        {
            error = default;
            return true;
        }

        if (normalized.Length > 300)
        {
            error = Error.Validation(ErrorCodes.Validation.MaxLength, $"{label} must be 300 characters or fewer.");
            return false;
        }

        if (!Uri.TryCreate(normalized, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            error = Error.Validation(ErrorCodes.Validation.InvalidFormat, $"{label} must be a valid http:// or https:// URL.");
            return false;
        }

        error = default;
        return true;
    }
}
