using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Commands.UpdateAdminInstitute;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Edit)]
public sealed class UpdateAdminInstituteEndpoint : Endpoint<
    UpdateAdminInstituteCommand,
    Results<Ok<ApiResponse<AdminInstituteDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateAdminInstituteEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{id:guid}");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Update an institute's details";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminInstituteDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateAdminInstituteCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
