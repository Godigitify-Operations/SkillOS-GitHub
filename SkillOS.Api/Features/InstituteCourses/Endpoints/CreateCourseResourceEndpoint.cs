using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseResource;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseResourceEndpoint : Endpoint<
    CreateCourseResourceCommand,
    Results<Created<ApiResponse<CourseResourceDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseResourceEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("courses/{courseSlug}/resources");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Add a resource to a course module/lecture";
            s.Description = "Creates a course resource (document, video, external link).";
        });
    }

    public override async Task<Results<Created<ApiResponse<CourseResourceDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseResourceCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? Route<string>("slug") ?? req.CourseSlug;
        var result = await _mediator.Send(req, ct);
        var location = result.IsError
            ? $"/api/institute/courses/{req.CourseSlug}"
            : $"/api/institute/courses/{req.CourseSlug}/resources/{result.Value.Id}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Resource created successfully");
    }
}
