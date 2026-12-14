using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.View)]
public sealed class GetInstituteSubmissionsSummaryEndpoint(IMediator mediator)
    : Endpoint<GetInstituteSubmissionsSummaryQuery, Results<Ok<ApiResponse<InstituteSubmissionSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("summary");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteSubmissionSummaryDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetInstituteSubmissionsSummaryQuery req, CancellationToken ct)
    {
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
