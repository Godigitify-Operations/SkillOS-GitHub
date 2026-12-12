using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

public sealed class GradeSubmissionRequest
{
    public Guid SubmissionId { get; set; }
    public decimal Score { get; set; }
    public string? FeedbackText { get; set; }
}

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.Edit)]
public sealed class GradeSubmissionEndpoint(IMediator mediator)
    : Endpoint<GradeSubmissionRequest, Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("{SubmissionId:guid}/grade");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GradeSubmissionRequest req, CancellationToken ct)
    {
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GradeSubmissionCommand(req.SubmissionId, req.Score, req.FeedbackText), ct));
    }
}
