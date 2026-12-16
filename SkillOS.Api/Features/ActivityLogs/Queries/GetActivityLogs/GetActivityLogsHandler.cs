using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.ActivityLogs.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.ActivityLogs.Queries.GetActivityLogs;

public sealed class GetActivityLogsHandler
    : IRequestHandler<GetActivityLogsQuery, ErrorOr<PagedResult<ActivityLogItemDto>>>
{
    private readonly IActivityLogRepository _activityLogs;
    private readonly IInstituteAdminInvitationRepository _adminInvitations;
    private readonly IMentorInvitationRepository _mentorInvitations;

    public GetActivityLogsHandler(
        IActivityLogRepository activityLogs,
        IInstituteAdminInvitationRepository adminInvitations,
        IMentorInvitationRepository mentorInvitations)
    {
        _activityLogs = activityLogs;
        _adminInvitations = adminInvitations;
        _mentorInvitations = mentorInvitations;
    }

    public async Task<ErrorOr<PagedResult<ActivityLogItemDto>>> Handle(
        GetActivityLogsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _activityLogs.Get().AsNoTracking().Where(a => !a.IsDeleted);

        var totalCount = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(a => a.CreatedAt)
            // Rows written in the same transaction share a timestamp; without a unique tiebreak their
            // order is undefined and paging repeats or skips them.
            .ThenByDescending(a => a.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(a => new
            {
                a.Id,
                CreatedByUserId = a.CreatedByUser != null ? (Guid?)a.CreatedByUser.Id : null,
                LearnerFullName = a.CreatedByUser != null && a.CreatedByUser.Learner != null
                    ? a.CreatedByUser.Learner.FullName
                    : null,
                UserName = a.CreatedByUser != null ? a.CreatedByUser.UserName : null,
                a.Action,
                a.EntityType,
                a.EntityName,
                a.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        var fallbackUserIds = rows
            .Where(r => r.CreatedByUserId.HasValue && string.IsNullOrWhiteSpace(r.LearnerFullName))
            .Select(r => r.CreatedByUserId!.Value)
            .Distinct()
            .ToList();

        var fallbackNames = new Dictionary<Guid, string>();
        if (fallbackUserIds.Count > 0)
        {
            var adminNames = await _adminInvitations.Get().AsNoTracking()
                .Where(i => i.UserId.HasValue
                    && fallbackUserIds.Contains(i.UserId.Value)
                    && i.Status == InvitationStatus.Accepted
                    && !string.IsNullOrWhiteSpace(i.FullName))
                .OrderByDescending(i => i.AcceptedAt)
                .Select(i => new { UserId = i.UserId!.Value, i.FullName })
                .ToListAsync(cancellationToken);

            foreach (var item in adminNames)
            {
                fallbackNames.TryAdd(item.UserId, item.FullName);
            }

            var remainingIds = fallbackUserIds.Where(id => !fallbackNames.ContainsKey(id)).ToList();
            if (remainingIds.Count > 0)
            {
                var mentorNames = await _mentorInvitations.Get().AsNoTracking()
                    .Where(i => i.UserId.HasValue
                        && remainingIds.Contains(i.UserId.Value)
                        && i.Status == InvitationStatus.Accepted
                        && !string.IsNullOrWhiteSpace(i.FullName))
                    .OrderByDescending(i => i.AcceptedAt)
                    .Select(i => new { UserId = i.UserId!.Value, i.FullName })
                    .ToListAsync(cancellationToken);

                foreach (var item in mentorNames)
                {
                    fallbackNames.TryAdd(item.UserId, item.FullName!);
                }
            }
        }

        return new PagedResult<ActivityLogItemDto>
        {
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            Items = rows
                .Select(a =>
                {
                    string? fullName = null;
                    var actorName = !string.IsNullOrWhiteSpace(a.LearnerFullName)
                        ? a.LearnerFullName
                        : a.CreatedByUserId.HasValue && fallbackNames.TryGetValue(a.CreatedByUserId.Value, out fullName)
                            ? fullName
                            : a.UserName;

                    return new ActivityLogItemDto(
                        a.Id,
                        string.IsNullOrWhiteSpace(actorName) ? "System" : actorName,
                        a.Action.ToString(),
                        a.EntityType,
                        a.EntityName,
                        a.CreatedAt);
                })
                .ToList(),
        };
    }
}
