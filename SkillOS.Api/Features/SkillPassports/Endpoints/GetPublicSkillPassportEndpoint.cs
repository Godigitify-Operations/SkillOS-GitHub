using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

public class GetPublicSkillPassportEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{handle}");
        Group<SkillPassportsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get public Skill Passport by handle";
            s.Description = "Returns a learner's public Skill Passport for QR/link sharing.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SkillPassportResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var handle = Route<string>("handle") ?? string.Empty;
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new GetPublicSkillPassportQuery(handle), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
