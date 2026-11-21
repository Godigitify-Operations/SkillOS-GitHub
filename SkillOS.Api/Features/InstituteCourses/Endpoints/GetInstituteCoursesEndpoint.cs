using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.View)]
public class GetInstituteCoursesEndpoint : Endpoint<
    GetInstituteCoursesQuery,
    Results<Ok<ApiResponse<PagedResult<InstituteCourseTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteCoursesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/institute/courses");
        Options(x => x.WithTags("InstituteCourses"));
        Summary(s =>
        {
            s.Summary = "Get college courses table for Institute Admin";
            s.Description = "Returns paginated courses offered at the institute with module, lab, and credit counts, filterable by semester and department.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<InstituteCourseTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetInstituteCoursesQuery req,
        CancellationToken ct)
    {
        req.PromoteUnknownQueryKeysToFilters(HttpContext.Request.Query);

        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
