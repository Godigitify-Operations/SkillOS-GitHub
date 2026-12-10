using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestAnalytics;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.StudentContests, PermissionType.View)]
public sealed class GetLearnerContestAnalyticsEndpoint : Endpoint<
    GetLearnerContestAnalyticsQuery,
    Results<Ok<ApiResponse<LearnerContestAnalyticsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetLearnerContestAnalyticsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("analytics");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get contest analytics and reports for the authenticated learner";
            s.Description = "Returns KPI metrics, monthly progression series, skill-wise accuracy, and completed contest report history.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerContestAnalyticsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetLearnerContestAnalyticsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
