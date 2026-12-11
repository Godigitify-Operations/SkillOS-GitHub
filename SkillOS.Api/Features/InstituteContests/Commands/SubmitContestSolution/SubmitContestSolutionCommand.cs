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
        var problemCode = request.ProblemCode.Trim().ToUpperInvariant();
        var problem = contest.Problems.FirstOrDefault(
            p => !p.IsDeleted && string.Equals(p.Code, problemCode, StringComparison.OrdinalIgnoreCase));

        if (problem is null)
        {
            return Error.NotFound(ErrorCodes.Contest.ProblemNotFound, _localizer[ErrorCodes.Contest.ProblemNotFound, problemCode]);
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
        var startReferenceUtc = contest.FlexibleStartWindow ? participant.JoinedAtUtc : contest.StartAtUtc;
        var minutesElapsed = Math.Max(0, (int)Math.Floor((nowUtc - startReferenceUtc).TotalMinutes));

        // Verdict and score are never accepted from the client; submissions start as Pending until judged server-side.
        var submission = new InstituteContestSubmission
        {
            Id = Guid.NewGuid(),
            ContestId = contest.Id,
            ProblemId = problem.Id,
            ParticipantId = participant.Id,
            UserId = _userContext.UserId,
            ProblemCodeSnapshot = problem.Code,
            ProblemTitleSnapshot = problem.Title,
            Language = language,
            SourceCode = request.SourceCode,
            Verdict = "Pending",
            Score = 0,
            RuntimeMs = 0,
            MinutesElapsed = minutesElapsed,
            SubmittedAtUtc = nowUtc,
        };

        participant.LastActiveAtUtc = nowUtc;
        submission.AddDomainEvent(new SkillOS.Domain.Events.ContestSubmissionQueuedEvent(submission.Id));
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
