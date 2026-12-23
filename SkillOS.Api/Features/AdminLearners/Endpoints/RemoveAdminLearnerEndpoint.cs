using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Commands.RemoveAdminLearner;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Delete)]
public sealed class RemoveAdminLearnerEndpoint(IMediator mediator)
    : Endpoint<
        AdminLearnerIdRouteRequest,
        Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("{id:guid}");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminLearnerIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RemoveAdminLearnerCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}
