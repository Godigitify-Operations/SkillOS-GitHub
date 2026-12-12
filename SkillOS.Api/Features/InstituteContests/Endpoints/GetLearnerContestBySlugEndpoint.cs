using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestBySlug;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAuthenticated]
public sealed class GetLearnerContestBySlugEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<LearnerContestDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetLearnerContestBySlugEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{slug}");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get learner contest details by slug";
            s.Description = "Returns contest details, syllabus breakdown, rules, and registration status for a learner.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerContestDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new GetLearnerContestBySlugQuery(slug, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
