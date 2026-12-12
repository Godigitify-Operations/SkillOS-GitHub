using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.LearnerCourses;

[SkillOSAuthenticated]
public sealed class EnrollLearnerCourseEndpoint(IMediator mediator)
    : Endpoint<EnrollLearnerCourse, Results<Ok<ApiResponse<EnrollCourseResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("courses/{Slug}/enroll");
        Group<LearnerCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Enroll in a SkillOS course";
            s.Description = "Enrolls the authenticated learner into a published SkillOS course so they can access modules, labs, assignments, and resources.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<EnrollCourseResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        EnrollLearnerCourse req,
        CancellationToken ct)
    {
        return ResponseHandler.ProcessErrorOrOk(await mediator.Send(req, ct));
    }
}
