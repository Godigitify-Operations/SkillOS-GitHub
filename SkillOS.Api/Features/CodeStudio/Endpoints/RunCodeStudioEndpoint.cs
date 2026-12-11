using ErrorOr;
using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Services.JudgeBox;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.CodeStudio.Endpoints;

[SkillOSAuthenticated]
public sealed class RunCodeStudioEndpoint : Endpoint<
    JudgeBoxRunRequest,
    Results<Ok<ApiResponse<JudgeBoxRunResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IJudgeBoxClient _judgeBoxClient;

    public RunCodeStudioEndpoint(IJudgeBoxClient judgeBoxClient)
    {
        _judgeBoxClient = judgeBoxClient;
    }

    public override void Configure()
    {
        Post("run");
        Group<CodeStudioGroup>();
        Summary(s =>
        {
            s.Summary = "Run Code Studio compiler code via JudgeBox";
            s.Description = "Executes standalone code with optional standard input using the JudgeBox microservice.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<JudgeBoxRunResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        JudgeBoxRunRequest req,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Language) || string.IsNullOrWhiteSpace(req.SourceCode))
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxRunResponse>(
                Error.Validation("CodeStudio.InvalidInput", "Language and sourceCode are required."));
        }

        if (!_judgeBoxClient.IsConfigured)
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxRunResponse>(
                Error.Failure("CodeStudio.JudgeUnavailable", "JudgeBox is not configured."));
        }

        try
        {
            var result = await _judgeBoxClient.RunAsync(req, ct);
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxRunResponse>(result);
        }
        catch (HttpRequestException ex)
        {
            return ResponseHandler.ProcessErrorOrOk<JudgeBoxRunResponse>(
                Error.Failure("CodeStudio.JudgeError", $"JudgeBox request failed: {ex.Message}"));
        }
    }
}
