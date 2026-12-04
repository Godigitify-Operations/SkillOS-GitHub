using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.SkillPassports.Commands.RemovePassportSkill;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.Edit)]
public class RemovePassportSkillEndpoint : EndpointWithoutRequest<
    Results<NoContent, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("me/skills/{skillId:guid}");
        Group<SkillPassportsGroup>();
        Summary(s =>
        {
            s.Summary = "Remove a skill from my Skill Passport";
            s.Description = "Soft-deletes a manually added skill from the authenticated learner's Skill Passport.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var skillId = Route<Guid>("skillId");
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new RemovePassportSkillCommand(skillId), ct);
        return ResponseHandler.ProcessErrorOrNoContentWithoutConflict(result);
    }
}
