using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions.Endpoints;

public sealed class DownloadInstituteSubmissionBriefFileRequest
{
    public Guid SubmissionId { get; set; }
    public Guid FileId { get; set; }
    public string Source { get; set; } = InstituteSubmissionSources.LearnerWork;
}

[SkillOSAccess(MenuTypes.InstituteSubmissions, PermissionType.View)]
public sealed class DownloadInstituteSubmissionBriefFileEndpoint(IMediator mediator)
    : Endpoint<DownloadInstituteSubmissionBriefFileRequest, Results<Ok<ApiResponse<InstituteSubmissionDownloadDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{SubmissionId:guid}/brief-files/{FileId:guid}/download");
        Group<InstituteSubmissionsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteSubmissionDownloadDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(DownloadInstituteSubmissionBriefFileRequest req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new DownloadInstituteSubmissionBriefFileQuery(req.SubmissionId, req.FileId, req.Source), ct));
    }
}
