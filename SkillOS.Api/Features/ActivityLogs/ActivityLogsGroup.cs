using FastEndpoints;

namespace SkillOS.Api.Features.ActivityLogs;

public sealed class ActivityLogsGroup : Group
{
    public ActivityLogsGroup()
    {
        Configure("api/activity-logs", ep => ep.Description(x => x.WithTags("Activity Logs")));
    }
}
