using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteReports.Queries.GetStudentPerformanceReport;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteReports.Endpoints;

[SkillOSAccess(MenuTypes.InstituteDashboard, PermissionType.View)]
public sealed class GetStudentPerformanceReportEndpoint(IMediator mediator)
    : EndpointWithoutRequest<Results<Ok<ApiResponse<List<StudentPerformanceRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("student-performance");
        Group<InstituteReportsGroup>();
        Summary(s =>
        {
            s.Summary = "Get live student performance report for the institute";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<StudentPerformanceRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await mediator.Send(new GetStudentPerformanceReportQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
