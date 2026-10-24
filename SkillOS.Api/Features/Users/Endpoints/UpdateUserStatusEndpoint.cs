using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.Users.Commands.UpdateUserStatus;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

[SkillOSAccess(MenuTypes.ManageUsers, PermissionType.Edit)]
public class UpdateUserStatusEndpoint : Endpoint<UpdateUserStatusCommand, Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("/api/users/{Id}/status");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Enable or disable a user";
            s.Description = "Activates or deactivates a user account";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(UpdateUserStatusCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
