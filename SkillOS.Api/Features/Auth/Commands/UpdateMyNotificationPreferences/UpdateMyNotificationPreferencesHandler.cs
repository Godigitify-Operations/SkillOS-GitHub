using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyNotificationPreferences;

public sealed class UpdateMyNotificationPreferencesHandler
    : IRequestHandler<UpdateMyNotificationPreferencesCommand, ErrorOr<NotificationPreferencesResponse>>
{
    private readonly IUserNotificationPreferenceRepository _preferences;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public UpdateMyNotificationPreferencesHandler(
        IUserNotificationPreferenceRepository preferences,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _preferences = preferences;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<NotificationPreferencesResponse>> Handle(
        UpdateMyNotificationPreferencesCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var allowed = NotificationPreferenceKeys.Definitions
            .Where(d => d.IsAvailable)
            .ToDictionary(d => d.Key, d => d.Key, StringComparer.OrdinalIgnoreCase);

        var incoming = (request.Items ?? Array.Empty<NotificationPreferenceItemDto>())
            .Where(i => !string.IsNullOrWhiteSpace(i.Key) && allowed.ContainsKey(i.Key.Trim()))
            .GroupBy(i => allowed[i.Key.Trim()])
            .ToDictionary(g => g.Key, g => g.Last());

        var existing = await _preferences.Get()
            .AsTracking()
            .Where(p => !p.IsDeleted && p.UserId == userId && p.TemplateKey != null)
            .ToDictionaryAsync(p => p.TemplateKey!, StringComparer.OrdinalIgnoreCase, cancellationToken);

        foreach (var (key, item) in incoming)
        {
            if (existing.TryGetValue(key, out var entity))
            {
                entity.EnableInApp = item.EnableInApp;
                entity.EnableEmail = item.EnableEmail;
            }
            else
            {
                var created = new UserNotificationPreference
                {
                    UserId = userId,
                    TemplateKey = key,
                    EnableInApp = item.EnableInApp,
                    EnableEmail = item.EnableEmail,
                };
                await _preferences.AddAsync(created, cancellationToken);
                existing[key] = created;
            }
        }

        await _preferences.SaveChangesAsync(cancellationToken);

        var resultItems = NotificationPreferenceKeys.Definitions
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

        return new NotificationPreferencesResponse(resultItems);
    }
}
