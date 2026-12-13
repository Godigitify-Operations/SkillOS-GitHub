using ErrorOr;
using MediatR;
using SkillOS.Api.Features.ActivityLogs.DTOs;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.ActivityLogs.Queries.GetActivityLogs;

/// <summary>Activity log entries, newest first.</summary>
public class GetActivityLogsQuery : IRequest<ErrorOr<PagedResult<ActivityLogItemDto>>>
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
