using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateInstituteCourse;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateInstituteCourseEndpoint : Endpoint<
    CreateInstituteCourseCommand,
    Results<Created<ApiResponse<CreatedInstituteCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateInstituteCourseEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("courses");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Create a new institute course";
            s.Description = "Registers a new course within a university programme / department, semester, and credits, creating its initial curriculum structure.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CreatedInstituteCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateInstituteCourseCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(
            result,
            result.IsError ? string.Empty : $"/api/institute/courses/{result.Value.Slug}",
            "Course created successfully");
    }
}
