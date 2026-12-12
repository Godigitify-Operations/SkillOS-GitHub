using System.Net;
using System.Text;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

public class ExportCohortMembersRequest
{
    public Guid CohortId { get; set; }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
public class ExportCohortMembersEndpoint : Endpoint<ExportCohortMembersRequest, Results<FileContentHttpResult, NotFound<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ExportCohortMembersEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{cohortId:guid}/members/export");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Export cohort members as CSV";
        });
    }

    public override async Task<Results<FileContentHttpResult, NotFound<ApiErrorResponse>>> ExecuteAsync(
        ExportCohortMembersRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCohortMembersQuery { CohortId = req.CohortId }, ct);
        if (result.IsError)
        {
            var err = result.FirstError;
            return TypedResults.NotFound(new ApiErrorResponse(
                HttpStatusCode.NotFound,
                err.Description,
                [new SkillOSError(err.Code, err.Description)]));
        }

        var sb = new StringBuilder();
        sb.AppendLine("FullName,Email,JoinedOn,Status");

        static string Esc(string? v)
        {
            var s = v ?? string.Empty;
            if (s.Length > 0 && "=+-@\t\r".Contains(s[0]))
            {
                s = "'" + s;
            }
            return $"\"{s.Replace("\"", "\"\"")}\"";
        }

        foreach (var m in result.Value)
        {
            var statusLabel = m.IsPendingInvite ? (m.InviteStatus ?? "Invited") : m.Status.ToString();
            sb.AppendLine($"{Esc(m.FullName)},{Esc(m.Email)},{m.JoinedAt:yyyy-MM-dd},{Esc(statusLabel)}");
        }

        return TypedResults.File(
            Encoding.UTF8.GetBytes(sb.ToString()),
            contentType: "text/csv",
            fileDownloadName: $"cohort-{req.CohortId}-members.csv");
    }
}
