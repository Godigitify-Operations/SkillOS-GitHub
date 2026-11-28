using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLecture;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateCourseLectureEndpoint : Endpoint<
    UpdateCourseLectureCommand,
    Results<Ok<ApiResponse<CreatedLectureDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCourseLectureEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("courses/{courseSlug}/lectures/{lectureId}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Update a course lecture";
            s.Description = "Modifies an existing lecture within a course module, such as video URL/blob, duration, or preview settings.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CreatedLectureDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCourseLectureCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? req.CourseSlug;
        if (Route<Guid>("lectureId") != Guid.Empty)
        {
            req.LectureId = Route<Guid>("lectureId");
        }
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result, "Lecture updated successfully");
    }
}
