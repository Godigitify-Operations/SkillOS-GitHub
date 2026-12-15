using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.SubmitContestSolution;

public sealed record SubmitContestSolutionCommand(
    string Slug,
    string ProblemCode,
    string Language,
    string SourceCode,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<ContestSubmissionRowDto>>;

public sealed class SubmitContestSolutionHandler
    : IRequestHandler<SubmitContestSolutionCommand, ErrorOr<ContestSubmissionRowDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public SubmitContestSolutionHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IInstituteContestSubmissionRepository submissions,
        IUserRepository users,
        ILearnerRepository learners,
        IStudentInvitationRepository invitations,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _submissions = submissions;
        _users = users;
        _learners = learners;
        _invitations = invitations;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestSubmissionRowDto>> Handle(
        SubmitContestSolutionCommand request,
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
        if (participant.IntegrityNote.StartsWith("Test cancelled", StringComparison.OrdinalIgnoreCase))
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                participant.IntegrityNote);
        }

        var problemCode = request.ProblemCode.Trim().ToUpperInvariant();
        var problem = contest.Problems.FirstOrDefault(
            p => !p.IsDeleted && string.Equals(p.Code, problemCode, StringComparison.OrdinalIgnoreCase));

        if (problem is null)
        {
            return Error.NotFound(ErrorCodes.Contest.ProblemNotFound, _localizer[ErrorCodes.Contest.ProblemNotFound, problemCode]);
        }

        if (participant.CompletedAtUtc.HasValue)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                "This contest attempt has already been completed.");
        }

        if (participant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                participant.CancellationReason ?? participant.IntegrityNote);
        }

        if (contest.TabSwitchLimit > 0 && participant.TabSwitches >= contest.TabSwitchLimit)
        {
            return Error.Validation(
                ErrorCodes.Contest.NotAcceptingLiveActivity,
                "Tab switch limit exceeded. Submissions are locked until an administrator approves re-entry.");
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

        var nowUtc = DateTime.UtcNow;
        var submission = ContestAutoSubmitHelper.BuildPendingSubmission(
            contest,
            problem,
            participant,
            _userContext.UserId,
            language,
            request.SourceCode,
            nowUtc);

        participant.LastActiveAtUtc = nowUtc;
        if (string.Equals(participant.IntegrityNote, "Approved by admin", StringComparison.OrdinalIgnoreCase))
        {
            participant.IntegrityNote = "Clean";
        }
        await _submissions.AddAsync(submission, cancellationToken);

        return new ContestSubmissionRowDto(
            submission.Id,
            SubmittedAt: submission.SubmittedAtUtc.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            StudentName: participant.StudentNameSnapshot,
            RollNumber: participant.RollNumberSnapshot,
            ProblemCode: submission.ProblemCodeSnapshot,
            ProblemTitle: submission.ProblemTitleSnapshot,
            Language: submission.Language,
            Verdict: submission.Verdict,
            Score: submission.Score,
            RuntimeMs: submission.RuntimeMs,
            SourceCode: submission.SourceCode);
    }
}
