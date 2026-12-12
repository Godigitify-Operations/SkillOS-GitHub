using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
namespace SkillOS.Api.Features.LearnerCourses;
[SkillOSAuthenticated]
public sealed class GetAcademicContextEndpoint(IMediator mediator) : EndpointWithoutRequest<Results<Ok<ApiResponse<AcademicContext>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("academic-context");
        Group<LearnerCoursesGroup>();
    }
    public override async Task<Results<Ok<ApiResponse<AcademicContext>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetAcademicContext(), ct));
    }
}
