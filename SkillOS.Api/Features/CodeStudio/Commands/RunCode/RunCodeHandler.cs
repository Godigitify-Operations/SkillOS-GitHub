using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SkillOS.Api.Features.CodeStudio.Shared;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Commands.RunCode;

public sealed class RunCodeHandler : IRequestHandler<RunCodeCommand, ErrorOr<JudgeBoxRunResponse>>
{
    private readonly IJudgeBoxClient _judgeBoxClient;
    private readonly JudgeBoxOptions _judgeBoxOptions;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<RunCodeHandler> _logger;

    public RunCodeHandler(
        IJudgeBoxClient judgeBoxClient,
        IOptions<JudgeBoxOptions> judgeBoxOptions,
        IStringLocalizer localizer,
        ILogger<RunCodeHandler> logger)
    {
        _judgeBoxClient = judgeBoxClient;
        _judgeBoxOptions = judgeBoxOptions.Value;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<JudgeBoxRunResponse>> Handle(RunCodeCommand request, CancellationToken cancellationToken)
    {
        if (!_judgeBoxClient.IsConfigured)
        {
            return Error.Failure(
                ErrorCodes.CodeStudio.JudgeUnavailable,
                _localizer[ErrorCodes.CodeStudio.JudgeUnavailable]);
        }

        try
        {
            var judgeRequest = new JudgeBoxRunRequest(
                Language: request.Language.Trim(),
                SourceCode: request.SourceCode,
                Stdin: request.Stdin,
                SetupSql: request.SetupSql,
                CpuTimeLimitSeconds: _judgeBoxOptions.DefaultCpuTimeLimitSeconds,
                MemoryLimitKb: _judgeBoxOptions.DefaultMemoryLimitKb);

            return await _judgeBoxClient.RunAsync(judgeRequest, JudgeBoxCaller.Practice, cancellationToken);
        }
        catch (JudgeBoxException ex)
        {
            _logger.LogWarning(ex, "JudgeBox RunAsync failed with status {StatusCode} (IsTimeout={IsTimeout}).", ex.StatusCode, ex.IsTimeout);
            return CodeStudioRules.MapJudgeBoxError(ex, _localizer);
        }
    }
}
