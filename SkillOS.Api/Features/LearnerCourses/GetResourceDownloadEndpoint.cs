using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
namespace SkillOS.Api.Features.LearnerCourses;
[SkillOSAuthenticated]
public sealed class GetResourceDownloadEndpoint(IMediator mediator) : Endpoint<GetResourceDownload, Results<Ok<ApiResponse<MediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("api/learner/resources/{ResourceId:guid}/download");
        Description(x => x.WithTags("Learner Courses"));
    }
    public override async Task<Results<Ok<ApiResponse<MediaLinkDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetResourceDownload req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
