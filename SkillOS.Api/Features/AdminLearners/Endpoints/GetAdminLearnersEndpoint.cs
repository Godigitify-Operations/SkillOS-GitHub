using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearners;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetAdminLearnersEndpoint : Endpoint<
    GetAdminLearnersQuery,
    Results<Ok<ApiResponse<PagedResult<AdminLearnerTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminLearnersEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<AdminLearnersGroup>();
        Summary(s =>
        {
            s.Summary = "Get global learners and student invitations";
            s.Description = "Returns a paginated list of all enrolled learners and pending/past invitations across the platform.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<AdminLearnerTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminLearnersQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
