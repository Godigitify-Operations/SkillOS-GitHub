using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Commands.UpdateAdminLearnerRollNumber;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public sealed class UpdateAdminLearnerRollNumberEndpoint(IMediator mediator)
    : Endpoint<
        UpdateAdminLearnerRollNumberCommand,
        Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("{id:guid}/roll-number");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateAdminLearnerRollNumberCommand req,
        CancellationToken ct)
    {
        req.Id = Route<Guid>("id");
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}
