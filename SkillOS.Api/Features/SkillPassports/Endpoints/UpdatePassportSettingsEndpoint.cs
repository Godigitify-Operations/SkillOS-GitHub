using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.SkillPassports.Commands.UpdatePassportSettings;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.Edit)]
public class UpdatePassportSettingsEndpoint : Endpoint<
    UpdatePassportSettingsCommand,
    Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("me/settings");
        Group<SkillPassportsGroup>();
        Summary(s =>
        {
            s.Summary = "Update Skill Passport settings";
            s.Description = "Updates public handle, title badge, or public visibility of the authenticated learner's Skill Passport.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdatePassportSettingsCommand req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
