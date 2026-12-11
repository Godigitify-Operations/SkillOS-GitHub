using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMyNotificationPreferences;

public sealed record GetMyNotificationPreferencesQuery : IRequest<ErrorOr<NotificationPreferencesResponse>>;
