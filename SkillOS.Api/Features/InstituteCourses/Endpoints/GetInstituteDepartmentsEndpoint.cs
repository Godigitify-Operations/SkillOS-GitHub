using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Queries;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.View)]
public class GetInstituteDepartmentsEndpoint : Endpoint<
    GetInstituteDepartmentsQuery,
    Results<Ok<ApiResponse<List<DepartmentOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteDepartmentsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/institute/courses/departments");
        Options(x => x.WithTags("InstituteCourses"));
        Summary(s =>
        {
            s.Summary = "Department options for the institute courses table";
            s.Description = "Fields of study that have at least one active course — the options for the table's department filter.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<DepartmentOptionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetInstituteDepartmentsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
