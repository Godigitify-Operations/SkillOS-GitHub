using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.EvaluateContestSubmission;

public sealed record EvaluateContestSubmissionCommand(
    string Slug,
    Guid SubmissionId,
    string Verdict,
    int Score,
    int RuntimeMs,
    Guid? ContestId = null) : IRequest<ErrorOr<ContestSubmissionRowDto>>;

public sealed class EvaluateContestSubmissionHandler
    : IRequestHandler<EvaluateContestSubmissionCommand, ErrorOr<ContestSubmissionRowDto>>
{
    private static readonly HashSet<string> AllowedVerdicts = new(StringComparer.OrdinalIgnoreCase)
    {
        "Accepted",
        "Partial",
        "Wrong Answer",
        "Time Limit Exceeded",
    };

    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public EvaluateContestSubmissionHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        IInstituteContestParticipantRepository participants,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _participants = participants;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestSubmissionRowDto>> Handle(
        EvaluateContestSubmissionCommand request,
        CancellationToken cancellationToken)
    {
        var verdict = AllowedVerdicts.FirstOrDefault(v =>
            string.Equals(v, request.Verdict.Trim(), StringComparison.OrdinalIgnoreCase));
        if (verdict is null)
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidVerdict,
                _localizer[ErrorCodes.Contest.InvalidVerdict]);
        }

        var tenantResult = await InstituteContestTenantHelper.ResolveTenantContextAsync(
            _userContext,
            _users,
            _userRoles,
            _localizer,
            cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var contestResult = await InstituteContestTenantHelper.ResolveAdminContestAsync(
            _contests.Get().AsNoTracking().Include(c => c.Problems),
            tenant,
            request.Slug,
            request.ContestId,
            _localizer,
            cancellationToken);

        if (contestResult.IsError)
        {
            return contestResult.Errors;
        }

        var contest = contestResult.Value;

        var submission = await _submissions.Get()
            .FirstOrDefaultAsync(
                s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted,
                cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Contest.SubmissionNotFound, _localizer[ErrorCodes.Contest.SubmissionNotFound]);
        }

        var participant = await _participants.Get()
            .FirstOrDefaultAsync(
                p => p.Id == submission.ParticipantId && p.ContestId == contest.Id && !p.IsDeleted,
                cancellationToken);

        if (participant is null)
        {
            return Error.NotFound(ErrorCodes.Contest.ParticipantNotFound, _localizer[ErrorCodes.Contest.ParticipantNotFound]);
        }

        var problem = contest.Problems.FirstOrDefault(p => p.Id == submission.ProblemId && !p.IsDeleted);
        var maxPoints = problem?.Points ?? 100;

        submission.Verdict = verdict;
        submission.Score = ContestStatusRules.ComputeSubmissionScore(contest.ScoringStyle, verdict, request.Score, maxPoints);
        submission.RuntimeMs = Math.Max(0, request.RuntimeMs);

        await _submissions.SaveChangesAsync(cancellationToken);

        // Recalculate participant's total score (best score per problem) and penalty seconds per contest ScoringStyle.
        var allParticipantSubs = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && s.ParticipantId == participant.Id && !s.IsDeleted)
            .ToListAsync(cancellationToken);

        var problemGroups = allParticipantSubs.GroupBy(s => s.ProblemId).ToList();
        participant.TotalScore = problemGroups.Sum(g => g.Max(x => x.Score));

        var acceptedPenaltySeconds = 0;
        var wrongAttemptsBeforeAc = 0;
        foreach (var group in problemGroups)
        {
            var firstAc = group
                .Where(s => s.Verdict == "Accepted")
                .OrderBy(s => s.SubmittedAtUtc)
                .FirstOrDefault();
            if (firstAc is null) continue;

            acceptedPenaltySeconds += firstAc.MinutesElapsed * 60;
            wrongAttemptsBeforeAc += group.Count(
                s => s.Verdict != "Accepted"
                  && s.Verdict != "Pending"
                  && s.SubmittedAtUtc < firstAc.SubmittedAtUtc);
        }

        participant.PenaltySeconds = ContestStatusRules.ComputePenaltySeconds(
            contest.ScoringStyle,
            acceptedPenaltySeconds,
            wrongAttemptsBeforeAc);
        await _participants.SaveChangesAsync(cancellationToken);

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
