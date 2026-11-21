using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Onboarding.Commands.SaveLearnerOnboarding;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Endpoints;

[SkillOSAuthenticated]
public class SaveLearnerOnboardingEndpoint : Endpoint<
    SaveLearnerOnboardingCommand,
    Results<Ok<ApiResponse<LearnerOnboardingResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public SaveLearnerOnboardingEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Verbs(Http.POST, Http.PUT);
        Routes("/api/learners/onboarding");
        Options(x => x.WithTags("Learners", "Onboarding"));
        Summary(s =>
        {
            s.Summary = "Save learner onboarding profile or step";
            s.Description = "Persists education background, course, target role, institution, language, and assessment status into PostgreSQL learner record.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerOnboardingResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SaveLearnerOnboardingCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Onboarding profile saved successfully");
    }
}
