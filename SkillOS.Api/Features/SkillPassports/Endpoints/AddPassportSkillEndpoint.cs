using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Features.SkillPassports.Commands.AddPassportSkill;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.Add)]
public class AddPassportSkillEndpoint : Endpoint<
    AddPassportSkillCommand,
    Results<Created<ApiResponse<SkillPassportSkillItemDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("me/skills");
        Group<SkillPassportsGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.SkillMutationRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Add a skill to my Skill Passport";
            s.Description = "Adds a categorized technical skill entry to the authenticated learner's Skill Passport.";
        });
    }

    public override async Task<Results<Created<ApiResponse<SkillPassportSkillItemDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AddPassportSkillCommand req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(
            result,
            result.IsError ? "/api/skill-passports/me/skills" : $"/api/skill-passports/me/skills/{result.Value.Id}");
    }
}
