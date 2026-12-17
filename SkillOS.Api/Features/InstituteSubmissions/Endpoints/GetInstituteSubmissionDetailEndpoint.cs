using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

public sealed class GetInstituteSubmissionDetailRequest
{
    public Guid SubmissionId { get; set; }
    public string Source { get; set; } = InstituteSubmissionSources.LearnerWork;
}

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.View)]
public sealed class GetInstituteSubmissionDetailEndpoint(IMediator mediator)
    : Endpoint<GetInstituteSubmissionDetailRequest, Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{SubmissionId:guid}");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetInstituteSubmissionDetailRequest req, CancellationToken ct)
    {
        return ResponseHandler.ProcessErrorOrOkWithConflict(await mediator.Send(new GetInstituteSubmissionDetailQuery(req.SubmissionId, req.Source), ct));
    }
}
