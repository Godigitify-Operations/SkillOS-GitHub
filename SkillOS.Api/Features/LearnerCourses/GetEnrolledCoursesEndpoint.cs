using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerCourses;

[SkillOSAuthenticated]
public sealed class GetEnrolledCoursesEndpoint(IMediator mediator)
    : EndpointWithoutRequest<Results<Ok<ApiResponse<List<CourseSummaryDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("enrolled-courses");
        Group<LearnerCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "List enrolled SkillOS courses";
            s.Description = "Returns the SkillOS courses the authenticated learner has enrolled in.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<CourseSummaryDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        HttpContext.Response.Headers.CacheControl = "private, no-store";
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(new GetEnrolledCourses(), ct));
    }
}
