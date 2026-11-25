using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteBatches;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteStudents.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
public class GetInstituteBatchesEndpoint : Endpoint<
    GetInstituteBatchesQuery,
    Results<Ok<ApiResponse<GetInstituteBatchesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteBatchesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("batches");
        Group<InstituteStudentsGroup>();
        Summary(s =>
        {
            s.Summary = "Get available cohorts and batches for institute students";
            s.Description = "Returns the institute details and all active cohort/batch options.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GetInstituteBatchesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetInstituteBatchesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
