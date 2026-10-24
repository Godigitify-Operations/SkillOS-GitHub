using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.Users.Commands.CreateUser;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

[SkillOSAccess(MenuTypes.ManageUsers, PermissionType.Add)]
public class CreateUserEndpoint : Endpoint<CreateUserCommand, Results<Created<ApiResponse<Guid>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/users");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Create a user";
            s.Description = "Creates a new user account and assigns the given roles";
        });
    }

    public override async Task<Results<Created<ApiResponse<Guid>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CreateUserCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(result, result.IsError ? "/api/users" : $"/api/users/{result.Value}");
    }
}
