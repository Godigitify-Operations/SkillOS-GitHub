using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Queries.GetCourseMetadata;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.View)]
public class GetCourseMetadataEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<CourseMetadataDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCourseMetadataEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("course-metadata");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Get dynamic course metadata, categories and difficulties";
            s.Description = "Returns categories and difficulty levels for course creation and editing.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CourseMetadataDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCourseMetadataQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
