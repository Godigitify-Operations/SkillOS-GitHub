using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesSummary;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.View)]
public sealed class GetAdminInstitutesSummaryEndpoint : Endpoint<
    GetAdminInstitutesSummaryQuery,
    Results<Ok<ApiResponse<AdminInstitutesSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminInstitutesSummaryEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("summary");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Get institute totals and the most recently onboarded institutes";
            s.Description = "Returns the institute count, how many were added this calendar month in the IANA timeZone given (default Asia/Kolkata), and the five newest institutes with their student and programme counts.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminInstitutesSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminInstitutesSummaryQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
