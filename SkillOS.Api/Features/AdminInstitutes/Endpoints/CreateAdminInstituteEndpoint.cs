using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Commands.CreateAdminInstitute;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Add)]
public sealed class CreateAdminInstituteEndpoint : Endpoint<
    CreateAdminInstituteCommand,
    Results<Created<ApiResponse<CreateAdminInstituteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateAdminInstituteEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Create an institute and invite its admins";
            s.Description = "Creates the institute and, in the same transaction, invites up to five admins. An email that already has an active SkillOS account is added to the institute at once rather than sent an activation link.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CreateAdminInstituteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateAdminInstituteCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        var location = result.IsError ? string.Empty : $"/api/admin/institutes/{result.Value.Id}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Institute created");
    }
}
