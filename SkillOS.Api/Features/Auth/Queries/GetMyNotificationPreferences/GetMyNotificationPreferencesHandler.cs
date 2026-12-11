using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Queries.GetMyNotificationPreferences;

public sealed class GetMyNotificationPreferencesHandler
    : IRequestHandler<GetMyNotificationPreferencesQuery, ErrorOr<NotificationPreferencesResponse>>
{
    private readonly IUserNotificationPreferenceRepository _preferences;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetMyNotificationPreferencesHandler(
        IUserNotificationPreferenceRepository preferences,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _preferences = preferences;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<NotificationPreferencesResponse>> Handle(
        GetMyNotificationPreferencesQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var existing = await _preferences.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.UserId == userId && p.TemplateKey != null)
            .ToDictionaryAsync(p => p.TemplateKey!, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var items = NotificationPreferenceKeys.Definitions
            .Select(def =>
            {
                if (existing.TryGetValue(def.Key, out var pref))
                {
                    return new NotificationPreferenceItemDto(
                        def.Key,
                        pref.EnableInApp,
                        pref.EnableEmail,
                        def.Title,
                        def.Hint,
                        def.IsAvailable);
                }

                return new NotificationPreferenceItemDto(
                    def.Key,
                    EnableInApp: true,
                    EnableEmail: true,
                    def.Title,
                    def.Hint,
                    def.IsAvailable);
            })
            .ToList();

        return new NotificationPreferencesResponse(items);
    }
}
