using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Features.SkillPassports.Commands.SyncPassportSkills;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.Edit)]
public class SyncPassportSkillsEndpoint : Endpoint<
    SyncPassportSkillsCommand,
    Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("me/skills/sync");
        Group<SkillPassportsGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.SkillMutationRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Sync my Skill Passport skills";
            s.Description = "Atomically updates the learner's self-declared skills while preserving verified assessment skills.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SyncPassportSkillsCommand req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
