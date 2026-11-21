using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Features.Users.Queries.GetAllUsers;

namespace SkillOS.Api.Features.Users.Endpoints;

[SkillOSAccess(MenuTypes.ManageUsers, PermissionType.View)]
public class GetAllUsersEndpoint : Endpoint<GetAllUsersQuery, Results<Ok<ApiResponse<PagedResult<UserResponse>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("/api/users");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "List users";
            s.Description = "Returns a paged, searchable, sortable list of users";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<UserResponse>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetAllUsersQuery req, CancellationToken ct)
    {
        req.PromoteUnknownQueryKeysToFilters(HttpContext.Request.Query);

        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
