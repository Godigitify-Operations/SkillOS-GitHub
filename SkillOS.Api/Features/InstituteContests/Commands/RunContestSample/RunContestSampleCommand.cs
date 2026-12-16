using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.InstituteContests.Commands.RunContestSample;

public sealed record RunContestSampleCommand(
    string Slug,
    string ProblemCode,
    string Language,
    string SourceCode,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<RunContestSampleResultDto>>;

public sealed class RunContestSampleHandler
    : IRequestHandler<RunContestSampleCommand, ErrorOr<RunContestSampleResultDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IInstituteContestProblemTestCaseRepository _testCases;
    private readonly IJudgeBoxClient _judgeBox;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<RunContestSampleHandler> _logger;
    private readonly UserContext _userContext;

    public RunContestSampleHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IInstituteContestProblemTestCaseRepository testCases,
        IJudgeBoxClient judgeBox,
        IStringLocalizer localizer,
        ILogger<RunContestSampleHandler> logger,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _testCases = testCases;
        _judgeBox = judgeBox;
        _localizer = localizer;
        _logger = logger;
        _userContext = userContext;
    }

    public async Task<ErrorOr<RunContestSampleResultDto>> Handle(
        RunContestSampleCommand request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.SourceCode))
        {
            return Error.Validation(
                ErrorCodes.Contest.SourceRequired,
                _localizer[ErrorCodes.Contest.SourceRequired]);
        }

        if (request.SourceCode.Length > ContestStatusRules.MaxSourceCodeLength)
        {
            return Error.Validation(
                ErrorCodes.Contest.SourceTooLarge,
                _localizer[ErrorCodes.Contest.SourceTooLarge]);
        }

        if (!_judgeBox.IsConfigured)
        {
            return Error.Failure(
                "Contest.JudgeUnavailable",
                "Code execution service (JudgeBox) is not configured.");
        }

        var accessResult = await ContestParticipationHelper.EnsureParticipantAsync(
            _contests,
            _participants,
            _users,
            _learners,
            _invitations,
            _localizer,
            _userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: true,
            cancellationToken);

        if (accessResult.IsError)
        {
            return accessResult.Errors;
        }

        var (contest, participant) = accessResult.Value;
        if (participant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                participant.CancellationReason ?? participant.IntegrityNote);
        }
        var problemCode = request.ProblemCode.Trim().ToUpperInvariant();
        var problem = contest.Problems.FirstOrDefault(
            p => !p.IsDeleted && string.Equals(p.Code, problemCode, StringComparison.OrdinalIgnoreCase));

        if (problem is null)
        {
            return Error.NotFound(
                ErrorCodes.Contest.ProblemNotFound,
                _localizer[ErrorCodes.Contest.ProblemNotFound, problemCode]);
        }

        var language = string.IsNullOrWhiteSpace(request.Language)
            ? "python"
            : request.Language.Trim().ToLowerInvariant();

        if (contest.Languages.Count > 0 &&
            !contest.Languages.Any(l => string.Equals(l, language, StringComparison.OrdinalIgnoreCase)))
        {
            return Error.Validation(
                ErrorCodes.Contest.LanguageNotEnabled,
                _localizer[ErrorCodes.Contest.LanguageNotEnabled, language]);
        }

        var sampleCases = await _testCases.Get()
            .AsNoTracking()
            .Where(tc => tc.ProblemId == problem.Id && !tc.IsDeleted && !tc.IsHidden)
            .OrderBy(tc => tc.OrderIndex)
            .ToListAsync(cancellationToken);

        if (sampleCases.Count == 0)
        {
            return Error.Validation(
                "Contest.NoSampleTestCases",
                "No public sample test cases are configured for this problem.");
        }

        JudgeBoxEvaluateResponse response;
        try
        {
            response = await _judgeBox.EvaluateAsync(
                new JudgeBoxEvaluateRequest(
                    Language: language,
                    SourceCode: ContestStarterTemplates.ComposeSource(
                        problem.RunnerTemplateOverrides, language, request.SourceCode, problem.FunctionSignature),
                    TestCases: sampleCases.Select(tc => new JudgeBoxTestCaseInput(
                        TestCaseId: tc.Id.ToString(),
                        Input: tc.Input,
                        ExpectedOutput: tc.ExpectedOutput,
                        PointsWeight: Math.Max(0, tc.PointsWeight),
                        IsHidden: false)).ToList(),
                    SetupSql: problem.SetupSql),
                JudgeBoxCaller.Practice,
                cancellationToken);
        }
        catch (JudgeBoxException ex)
        {
            _logger.LogWarning(
                ex,
                "JudgeBox sample evaluation failed for contest {Slug} problem {ProblemCode}.",
                request.Slug,
                problemCode);

            return Error.Failure(
                "Contest.JudgeFailed",
                ex.IsTimeout
                    ? _localizer["Code execution timed out. Please try again."]
                    : _localizer["Code execution is temporarily unavailable. Please try again."]);
        }

        var sampleMap = sampleCases.ToDictionary(tc => tc.Id.ToString(), StringComparer.OrdinalIgnoreCase);
        var caseResults = response.Results.Select((r, idx) =>
        {
            sampleMap.TryGetValue(r.TestCaseId, out var tc);
            return new RunContestSampleCaseResultDto(
                TestCaseId: r.TestCaseId,
                Title: tc?.Title ?? $"Sample Case {idx + 1}",
                Passed: r.Passed,
                Verdict: r.Verdict,
                RuntimeMs: r.RuntimeMs,
                Input: tc?.Input,
                ExpectedOutput: tc?.ExpectedOutput ?? string.Empty,
                ActualOutput: r.ActualOutput,
                ErrorOutput: r.ErrorOutput);
        }).ToList();

        return new RunContestSampleResultDto(
            Verdict: response.Verdict,
            PassedCount: response.PassedCount,
            TotalCount: response.TotalCount,
            MaxRuntimeMs: response.MaxRuntimeMs,
            Cases: caseResults);
    }
}
