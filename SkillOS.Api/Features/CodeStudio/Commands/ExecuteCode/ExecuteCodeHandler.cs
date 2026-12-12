using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SkillOS.Api.Features.CodeStudio.Shared;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Commands.ExecuteCode;

public sealed class ExecuteCodeHandler : IRequestHandler<ExecuteCodeCommand, ErrorOr<JudgeBoxEvaluateResponse>>
{
    private readonly IJudgeBoxClient _judgeBoxClient;
    private readonly JudgeBoxOptions _judgeBoxOptions;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<ExecuteCodeHandler> _logger;

    public ExecuteCodeHandler(
        IJudgeBoxClient judgeBoxClient,
        IOptions<JudgeBoxOptions> judgeBoxOptions,
        IStringLocalizer localizer,
        ILogger<ExecuteCodeHandler> logger)
    {
        _judgeBoxClient = judgeBoxClient;
        _judgeBoxOptions = judgeBoxOptions.Value;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<JudgeBoxEvaluateResponse>> Handle(ExecuteCodeCommand request, CancellationToken cancellationToken)
    {
        if (!_judgeBoxClient.IsConfigured)
        {
            return Error.Failure(
                ErrorCodes.CodeStudio.JudgeUnavailable,
                _localizer[ErrorCodes.CodeStudio.JudgeUnavailable]);
        }

        try
        {
            var judgeRequest = new JudgeBoxEvaluateRequest(
                Language: request.Language.Trim(),
                SourceCode: request.SourceCode,
                TestCases: request.TestCases,
                SetupSql: request.SetupSql,
                CpuTimeLimitSeconds: _judgeBoxOptions.DefaultCpuTimeLimitSeconds,
                MemoryLimitKb: _judgeBoxOptions.DefaultMemoryLimitKb,
                IgnoreTrailingWhitespace: request.IgnoreTrailingWhitespace,
                IgnoreRowOrder: request.IgnoreRowOrder);

            return await _judgeBoxClient.EvaluateAsync(judgeRequest, JudgeBoxCaller.Practice, cancellationToken);
        }
        catch (JudgeBoxException ex)
        {
            _logger.LogWarning(ex, "JudgeBox EvaluateAsync failed with status {StatusCode} (IsTimeout={IsTimeout}).", ex.StatusCode, ex.IsTimeout);
            return CodeStudioRules.MapJudgeBoxError(ex, _localizer);
        }
    }
}
