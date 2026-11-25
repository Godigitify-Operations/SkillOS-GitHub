using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteStudents;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteStudents.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
public class GetInstituteStudentsEndpoint : Endpoint<
    GetInstituteStudentsQuery,
    Results<Ok<ApiResponse<PagedResult<InstituteStudentTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteStudentsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<InstituteStudentsGroup>();
        Summary(s =>
        {
            s.Summary = "Get enrolled students and invitations roster";
            s.Description = "Returns the paginated list of students enrolled and invited for the institute.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<InstituteStudentTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetInstituteStudentsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
