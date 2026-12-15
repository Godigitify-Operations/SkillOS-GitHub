using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.View)]
public sealed class GetInstituteSubmissionFiltersEndpoint(IMediator mediator)
    : Endpoint<GetInstituteSubmissionFiltersQuery, Results<Ok<ApiResponse<PagedResult<InstituteSubmissionFilterOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("filters");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<InstituteSubmissionFilterOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetInstituteSubmissionFiltersQuery req, CancellationToken ct)
    {
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
