using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Courses.Commands.UpdateCourse;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateCourseEndpoint : Endpoint<
    UpdateCourseCommand,
    Results<Ok<ApiResponse<CreatedCourseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCourseEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{CourseSlug}");
        Group<CoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Update a SkillOS course";
            s.Description = "Updates SkillOS catalog course details, pricing, media, highlights, career outcomes, projects, and instructor.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CreatedCourseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCourseCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "SkillOS course updated successfully");
    }
}
