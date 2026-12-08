using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Queries.CheckLearnersByEmail;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
public class CheckLearnersByEmailEndpoint : Endpoint<
    CheckLearnersByEmailQuery,
    Results<Ok<ApiResponse<List<CheckLearnerResultDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CheckLearnersByEmailEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("check-learners");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Check which emails have existing records in tbl_learners";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<CheckLearnerResultDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CheckLearnersByEmailQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
