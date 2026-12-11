using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
namespace SkillOS.Api.Features.LearnerCourses;
[SkillOSAuthenticated]
public sealed class GetLearnerCoursesEndpoint(IMediator mediator) : Endpoint<GetLearnerCourses, Results<Ok<ApiResponse<LearnerCoursesDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("api/learner/courses");
        Description(x => x.WithTags("Learner Courses"));
    }
    public override async Task<Results<Ok<ApiResponse<LearnerCoursesDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(GetLearnerCourses req, CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
