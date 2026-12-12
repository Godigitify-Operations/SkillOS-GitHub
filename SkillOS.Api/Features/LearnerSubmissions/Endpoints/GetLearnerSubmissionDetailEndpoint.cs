using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerSubmissions.Endpoints;

public sealed class GetLearnerSubmissionDetailRequest
{
    public Guid WorkItemId { get; set; }
}

[SkillOSAuthenticated]
public sealed class GetLearnerSubmissionDetailEndpoint(IMediator mediator)
    : Endpoint<GetLearnerSubmissionDetailRequest, Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{WorkItemId:guid}");
        Group<LearnerSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<SubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetLearnerSubmissionDetailRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetLearnerSubmissionDetail(req.WorkItemId), ct));
    }
}
