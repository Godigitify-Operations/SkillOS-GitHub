using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseLabEndpoint : Endpoint<
    CreateCourseLabCommand,
    Results<Created<ApiResponse<CourseLabDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseLabEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("/api/institute/courses/{CourseSlug}/labs");
        Options(x => x.WithTags("InstituteCourses"));
        Summary(s =>
        {
            s.Summary = "Add a lab to a course lesson";
            s.Description = "Adds a coding lab to an existing lesson that has none, or to a new lesson when LessonId is omitted. 409 when the lesson already has a lab or the lab code is taken; editing a lab is PUT .../labs/{LabId}.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CourseLabDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseLabCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        var location = result.IsError
            ? $"/api/institute/courses/{req.CourseSlug}"
            : $"/api/institute/courses/{req.CourseSlug}/labs/{result.Value.LabId}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Lab created");
    }
}
