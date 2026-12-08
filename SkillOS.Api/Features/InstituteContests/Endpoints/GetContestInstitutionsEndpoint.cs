using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetContestInstitutions;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.View)]
public sealed class GetContestInstitutionsEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<IReadOnlyList<ContestInstitutionOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetContestInstitutionsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("lookups/institutions");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "List institutions available for hosting contests";
            s.Description = "Returns active institutions and their cohorts for contest targeting (all for SuperAdmin, own institute for InstituteAdmin).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<IReadOnlyList<ContestInstitutionOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetContestInstitutionsQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
