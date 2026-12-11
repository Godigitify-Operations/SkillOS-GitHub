using ErrorOr;
using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Services.JudgeBox;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.CodeStudio.Endpoints;

[SkillOSAuthenticated]
public sealed class ExecuteCodeStudioEndpoint : Endpoint<
    JudgeBoxEvaluateRequest,
    Results<Ok<ApiResponse<JudgeBoxEvaluateResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IJudgeBoxClient _judgeBoxClient;

    public ExecuteCodeStudioEndpoint(IJudgeBoxClient judgeBoxClient)
    {
        _judgeBoxClient = judgeBoxClient;
    }

    public override void Configure()
    {
        Post("execute");
        Group<CodeStudioGroup>();
        Summary(s =>
        {
            s.Summary = "Execute and evaluate Code Studio code via JudgeBox";
            s.Description = "Runs learner code against provided test cases using the JudgeBox microservice.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<JudgeBoxEvaluateResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        JudgeBoxEvaluateRequest req,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Language) || string.IsNullOrWhiteSpace(req.SourceCode))
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxEvaluateResponse>(
                Error.Validation("CodeStudio.InvalidInput", "Language and sourceCode are required."));
        }

        if (req.TestCases == null || req.TestCases.Count == 0)
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxEvaluateResponse>(
                Error.Validation("CodeStudio.TestCasesRequired", "At least one test case is required."));
        }

        if (!_judgeBoxClient.IsConfigured)
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxEvaluateResponse>(
                Error.Failure("CodeStudio.JudgeUnavailable", "JudgeBox is not configured."));
        }

        try
        {
            var result = await _judgeBoxClient.EvaluateAsync(req, ct);
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxEvaluateResponse>(result);
        }
        catch (HttpRequestException ex)
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxEvaluateResponse>(
                Error.Failure("CodeStudio.JudgeError", $"JudgeBox request failed: {ex.Message}"));
        }
    }
}
