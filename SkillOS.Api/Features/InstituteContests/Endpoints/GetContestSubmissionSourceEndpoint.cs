using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Queries.GetContestSubmissionSource;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class GetContestSubmissionSourceEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<ContestSubmissionSourceDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetContestSubmissionSourceEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{slug}/submissions/{submissionId:guid}/source");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get submission source code for review";
            s.Description = "Fetches submitted source code on demand for an authorized contest reviewer.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestSubmissionSourceDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var submissionId = Route<Guid>("submissionId");
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new GetContestSubmissionSourceQuery(slug, submissionId, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
