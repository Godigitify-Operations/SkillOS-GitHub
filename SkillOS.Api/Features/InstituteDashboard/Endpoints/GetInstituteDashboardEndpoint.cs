using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteDashboard.DTOs;
using SkillOS.Api.Features.InstituteDashboard.Queries.GetInstituteDashboard;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteDashboard.Endpoints;

[SkillOSAccess(MenuTypes.InstituteDashboard, PermissionType.View)]
public sealed class GetInstituteDashboardEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<InstituteDashboardDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteDashboardEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<InstituteDashboardGroup>();
        Summary(s =>
        {
            s.Summary = "Get institute admin dashboard analytics and activity";
            s.Description = "Returns 6-month enrollment trend, server-side content totals, and recent institute activity.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteDashboardDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetInstituteDashboardQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
