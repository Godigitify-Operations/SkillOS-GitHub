using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerStats;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public sealed class GetAdminLearnerStatsEndpoint : Endpoint<
    GetAdminLearnerStatsQuery,
    Results<Ok<ApiResponse<AdminLearnerStatsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminLearnerStatsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("stats");
        Group<AdminLearnersGroup>();
        Summary(s =>
        {
            s.Summary = "Get platform-wide student totals and monthly registrations";
            s.Description = "Returns the total student count, this month's registrations, and new accounts per calendar month for the last 12 months, oldest first. Months are counted in the IANA timeZone given (default Asia/Kolkata).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminLearnerStatsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminLearnerStatsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
