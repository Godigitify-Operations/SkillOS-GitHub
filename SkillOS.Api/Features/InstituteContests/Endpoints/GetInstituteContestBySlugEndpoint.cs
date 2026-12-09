using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestBySlug;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.View)]
public sealed class GetInstituteContestBySlugEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteContestBySlugEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{slug}");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get institute contest by slug";
            s.Description = "Returns a single contest belonging to the authenticated institute staff member's university.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new GetInstituteContestBySlugQuery(slug, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
