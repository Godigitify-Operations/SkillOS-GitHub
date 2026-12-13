using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstituteById;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.View)]
public sealed class GetAdminInstituteByIdEndpoint : Endpoint<
    GetAdminInstituteByIdQuery,
    Results<Ok<ApiResponse<AdminInstituteDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminInstituteByIdEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{id:guid}");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Get an institute with its admins";
            s.Description = "Returns the institute's details, counts, and its admins: accounts holding the institute admin role, then outstanding invitations.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<AdminInstituteDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminInstituteByIdQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
