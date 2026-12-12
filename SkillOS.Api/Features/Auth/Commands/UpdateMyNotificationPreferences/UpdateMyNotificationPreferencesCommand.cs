using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyNotificationPreferences;

public sealed record UpdateMyNotificationPreferencesCommand(
    IReadOnlyList<NotificationPreferenceItemDto> Items) : IRequest<ErrorOr<NotificationPreferencesResponse>>;
