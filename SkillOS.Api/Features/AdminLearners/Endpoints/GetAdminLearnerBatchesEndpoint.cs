using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerBatches;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetAdminLearnerBatchesEndpoint : Endpoint<
    GetAdminLearnerBatchesQuery,
    Results<Ok<ApiResponse<GetAdminLearnerBatchesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminLearnerBatchesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("batches");
        Group<AdminLearnersGroup>();
        Summary(s =>
        {
            s.Summary = "Get universities and cohort batches for SuperAdmin learner onboarding";
            s.Description = "Returns active universities and cohort/batch options for the selected university.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GetAdminLearnerBatchesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminLearnerBatchesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
