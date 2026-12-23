using FastEndpoints;
using Microsoft.AspNetCore.Http;

namespace SkillOS.Api.Features.InstituteReports.Endpoints;

public sealed class InstituteReportsGroup : Group
{
    public InstituteReportsGroup()
    {
        Configure("institute/reports", ep =>
        {
            ep.Description(x => x.WithTags("Institute Reports"));
        });
    }
}
