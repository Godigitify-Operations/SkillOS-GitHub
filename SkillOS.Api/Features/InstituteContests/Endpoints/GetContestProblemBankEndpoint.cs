using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetContestProblemBank;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.View)]
public sealed class GetContestProblemBankEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<IReadOnlyList<ContestProblemBankItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetContestProblemBankEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("lookups/problem-bank");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "List coding problems available for contests";
            s.Description = "Returns active coding labs and their test-case counts scoped to the selected institution or SkillOS library.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<IReadOnlyList<ContestProblemBankItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var universityId = Query<Guid?>("universityId", isRequired: false);
        var search = Query<string?>("search", isRequired: false);
        var result = await _mediator.Send(new GetContestProblemBankQuery(universityId, search), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
