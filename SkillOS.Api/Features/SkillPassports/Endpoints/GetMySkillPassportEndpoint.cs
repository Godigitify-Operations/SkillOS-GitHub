using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Queries.GetMySkillPassport;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.View)]
public class GetMySkillPassportEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("me");
        Group<SkillPassportsGroup>();
        Summary(s =>
        {
            s.Summary = "Get my Skill Passport";
            s.Description = "Returns the authenticated learner's Skill Passport, initializing it from their profile if needed.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new GetMySkillPassportQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
