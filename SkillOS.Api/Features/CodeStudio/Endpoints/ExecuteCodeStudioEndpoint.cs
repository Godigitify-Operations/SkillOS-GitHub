using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Extensions;
using SkillOS.Api.Features.CodeStudio.Commands.ExecuteCode;
using SkillOS.Api.Features.CodeStudio.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Endpoints;

[SkillOSAccess(MenuTypes.CodeStudio, PermissionType.View)]
public sealed class ExecuteCodeStudioEndpoint : Endpoint<
    ExecuteCodeStudioRequest,
    Results<Ok<ApiResponse<JudgeBoxEvaluateResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ExecuteCodeStudioEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("execute");
        Group<CodeStudioGroup>();
        Options(x => x.RequireRateLimiting(HttpPolicyExtensions.CodeExecutionRateLimitPolicy));
        Summary(s =>
        {
            s.Summary = "Execute and evaluate Code Studio code via JudgeBox";
            s.Description = "Runs learner code against provided test cases using the JudgeBox microservice.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<JudgeBoxEvaluateResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ExecuteCodeStudioRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(
            new ExecuteCodeCommand(
                req.Language,
                req.SourceCode,
                req.TestCases,
                req.SetupSql,
                req.IgnoreTrailingWhitespace,
                req.IgnoreRowOrder),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
