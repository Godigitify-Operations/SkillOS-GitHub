using SkillOS.Domain.Common;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.View)]
public sealed class GetAdminInstitutesEndpoint : Endpoint<
    GetAdminInstitutesQuery,
    Results<Ok<ApiResponse<PagedResult<AdminInstituteListItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetAdminInstitutesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "List institutes";
            s.Description = "Newest first. Filters: search (name, short name, code, city), state, and adminStatus = active | pending | none.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<AdminInstituteListItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminInstitutesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
