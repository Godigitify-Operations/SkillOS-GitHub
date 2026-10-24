using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.Users.Commands.UpdateUser;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

[SkillOSAccess(MenuTypes.ManageUsers, PermissionType.Edit)]
public class UpdateUserEndpoint : Endpoint<UpdateUserCommand, Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("/api/users/{Id}");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Update a user";
            s.Description = "Updates a user's details and replaces their assigned role set";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(UpdateUserCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
