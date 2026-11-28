using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLecture;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class CreateCourseLectureEndpoint : Endpoint<
    CreateCourseLectureCommand,
    Results<Created<ApiResponse<CreatedLectureDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCourseLectureEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("courses/{courseSlug}/lectures");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Add a lecture to a course module";
            s.Description = "Creates a new lecture under an existing course module.";
        });
    }

    public override async Task<Results<Created<ApiResponse<CreatedLectureDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCourseLectureCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? Route<string>("slug") ?? req.CourseSlug;
        var result = await _mediator.Send(req, ct);
        var location = result.IsError
            ? $"/api/institute/courses/{req.CourseSlug}"
            : $"/api/institute/courses/{req.CourseSlug}/lectures/{result.Value.LectureId}";
        return ResponseHandler.ProcessErrorOrCreated(result, location, "Lecture created successfully");
    }
}
