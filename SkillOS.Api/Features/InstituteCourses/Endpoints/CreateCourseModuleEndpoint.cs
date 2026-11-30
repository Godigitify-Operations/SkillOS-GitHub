using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseModule;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseModuleEndpoint : Endpoint<
    CreateCourseModuleCommand,
    Results<Created<ApiResponse<CourseModuleDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseModuleEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("courses/{courseSlug}/modules");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Add a curriculum module with lessons to a course";
            s.Description = "Creates a curriculum module and its child instructional lessons for institute course management.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CourseModuleDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseModuleCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        var location = result.IsError
            ? $"/api/institute/courses/{req.CourseSlug}"
            : $"/api/institute/courses/{req.CourseSlug}/modules/{result.Value.ModuleId}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Module created successfully");
    }
}
