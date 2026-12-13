using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.ActivityLogs.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.ActivityLogs.Queries.GetActivityLogs;

public sealed class GetActivityLogsHandler
    : IRequestHandler<GetActivityLogsQuery, ErrorOr<PagedResult<ActivityLogItemDto>>>
{
    private readonly IActivityLogRepository _activityLogs;

    public GetActivityLogsHandler(IActivityLogRepository activityLogs)
    {
        _activityLogs = activityLogs;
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
                ActorName = a.CreatedByUser != null ? a.CreatedByUser.UserName : null,
                a.Action,
                a.EntityType,
                a.EntityName,
                a.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<ActivityLogItemDto>
        {
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            Items = rows
                .Select(a => new ActivityLogItemDto(
                    a.Id,
                    string.IsNullOrWhiteSpace(a.ActorName) ? "System" : a.ActorName,
                    a.Action.ToString(),
                    a.EntityType,
                    a.EntityName,
                    a.CreatedAt))
                .ToList(),
        };
    }
}
