using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

public class GetPublicSkillPassportEndpoint : Endpoint<
    GetPublicSkillPassportQuery,
    Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("public/{handle}");
        Group<SkillPassportsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get public Skill Passport by handle";
            s.Description = "Returns a learner's public Skill Passport for QR/link sharing.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetPublicSkillPassportQuery req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
