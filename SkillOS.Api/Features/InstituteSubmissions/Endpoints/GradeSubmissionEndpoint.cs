using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

public sealed class GradeSubmissionRequest
{
    public Guid SubmissionId { get; set; }
    public Guid AttemptId { get; set; }
    public string ExpectedVersion { get; set; } = string.Empty;
    public string Source { get; set; } = InstituteSubmissionSources.LearnerWork;
    public decimal? Score { get; set; }
    public string? FeedbackText { get; set; }
}

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.Edit)]
public sealed class GradeSubmissionEndpoint(IMediator mediator)
    : Endpoint<GradeSubmissionRequest, Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("{SubmissionId:guid}/grade");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteSubmissionDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GradeSubmissionRequest req, CancellationToken ct)
    {
        if (!req.Score.HasValue)
        {
            return ResponseHandler.ProcessErrorOrOkWithConflict<InstituteSubmissionDetailDto>(
                ErrorOr.Error.Validation(ErrorCodes.Submission.InvalidScore, "Score is required."));
        }

        return ResponseHandler.ProcessErrorOrOkWithConflict(
            await mediator.Send(
                new GradeSubmissionCommand(req.SubmissionId, req.AttemptId, req.ExpectedVersion, req.Score.Value, req.FeedbackText, req.Source),
                ct));
    }
}
