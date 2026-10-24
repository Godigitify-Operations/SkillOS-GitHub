using System;
using SkillOS.Api.Features.Users.Commands.Login;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

// Deliberately no [SkillOSAccess] — login must be reachable without a token.
public class LoginEndpoint : Endpoint<LoginCommand, Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/users/login");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Login a user";
            s.Description = "Logs in a user with the provided credentials";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(LoginCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
