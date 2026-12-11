using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Courses.Commands.CreateCourse;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseEndpoint : Endpoint<
    CreateCourseCommand,
    Results<Created<ApiResponse<CreatedCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("");
        Group<CoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Create a new SkillOS course";
            s.Description = "Creates a SkillOS catalog course with pricing, media, highlights, career outcomes, projects, and instructor details.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CreatedCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(
            result,
            result.IsError ? string.Empty : $"/api/courses/{result.Value.Slug}",
            "SkillOS course created successfully");
    }
}
