using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Queries.CheckAdminLearnersByEmail;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class CheckAdminLearnersByEmailEndpoint : Endpoint<
    CheckAdminLearnersByEmailQuery,
    Results<Ok<ApiResponse<List<CheckLearnerResultDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CheckAdminLearnersByEmailEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("check-learners");
        Group<AdminLearnersGroup>();
        Summary(s =>
        {
            s.Summary = "Check which emails already belong to learners of a university";
            s.Description = "SuperAdmin onboarding pre-check, scoped by the university chosen in the wizard.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<CheckLearnerResultDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CheckAdminLearnersByEmailQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
