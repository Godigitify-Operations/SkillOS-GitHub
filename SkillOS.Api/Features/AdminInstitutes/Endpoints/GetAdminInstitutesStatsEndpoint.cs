using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesStats;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.View)]
public sealed class GetAdminInstitutesStatsEndpoint : Endpoint<
    GetAdminInstitutesStatsQuery,
    Results<Ok<ApiResponse<AdminInstitutesStatsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminInstitutesStatsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("stats");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Get institute totals";
            s.Description = "Institutes, active institute admins, pending admin invites and how many of those lapse within seven days.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminInstitutesStatsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminInstitutesStatsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
