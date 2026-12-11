using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Features.CodeStudio.Commands.RunCode;
using SkillOS.Api.Features.CodeStudio.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Endpoints;

[SkillOSAccess(MenuTypes.CodeStudio, PermissionType.View)]
public sealed class RunCodeStudioEndpoint : Endpoint<
    RunCodeStudioRequest,
    Results<Ok<ApiResponse<JudgeBoxRunResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public RunCodeStudioEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("run");
        Group<CodeStudioGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.CodeExecutionRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Run Code Studio compiler code via JudgeBox";
            s.Description = "Executes standalone code with optional standard input using the JudgeBox microservice.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<JudgeBoxRunResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RunCodeStudioRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(
            new RunCodeCommand(req.Language, req.SourceCode, req.Stdin, req.SetupSql),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
