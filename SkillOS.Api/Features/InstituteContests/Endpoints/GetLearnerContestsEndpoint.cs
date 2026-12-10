using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContests;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.StudentContests, PermissionType.View)]
public sealed class GetLearnerContestsEndpoint : Endpoint<
    GetLearnerContestsQuery,
    Results<Ok<ApiResponse<LearnerContestsPageDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetLearnerContestsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "List contests visible to the authenticated learner";
            s.Description = "Returns ongoing, upcoming, and completed contests (public or scoped to the learner's institute/cohort).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerContestsPageDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetLearnerContestsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
