using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.Commands.UpdateInstituteCourse;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Edit)]
public class UpdateInstituteCourseEndpoint : Endpoint<
    UpdateInstituteCourseCommand,
    Results<Ok<ApiResponse<CreatedInstituteCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateInstituteCourseEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("courses/{courseSlug}");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Update institute course details";
            s.Description = "Updates course title, code, department, semester, credits, category, and difficulty.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CreatedInstituteCourseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateInstituteCourseCommand req,
        CancellationToken ct)
    {
        req.CourseSlug = Route<string>("courseSlug") ?? req.CourseSlug;
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result, "Course updated successfully");
    }
}
