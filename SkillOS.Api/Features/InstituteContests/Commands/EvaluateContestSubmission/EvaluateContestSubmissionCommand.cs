using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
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
    private readonly ApplicationDbContext _db;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public EvaluateContestSubmissionHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        ApplicationDbContext db,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _db = db;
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

        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        var submission = await _db.Set<SkillOS.Domain.InstituteContests.InstituteContestSubmission>()
            .FirstOrDefaultAsync(
                s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted,
                cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Contest.SubmissionNotFound, _localizer[ErrorCodes.Contest.SubmissionNotFound]);
        }

        var participantExists = await _db.Set<SkillOS.Domain.InstituteContests.InstituteContestParticipant>()
            .Where(p => p.Id == submission.ParticipantId && p.ContestId == contest.Id && !p.IsDeleted)
            .ExecuteUpdateAsync(setters => setters.SetProperty(p => p.TotalScore, p => p.TotalScore), cancellationToken);
        if (participantExists == 0)
        {
            return Error.NotFound(ErrorCodes.Contest.ParticipantNotFound, _localizer[ErrorCodes.Contest.ParticipantNotFound]);
        }

        var participant = await _db.Set<SkillOS.Domain.InstituteContests.InstituteContestParticipant>()
            .FirstOrDefaultAsync(
                p => p.Id == submission.ParticipantId && p.ContestId == contest.Id && !p.IsDeleted,
                cancellationToken);

        if (participant is null)
        {
            return Error.NotFound(ErrorCodes.Contest.ParticipantNotFound, _localizer[ErrorCodes.Contest.ParticipantNotFound]);
        }

        var problem = contest.Problems.FirstOrDefault(p => p.Id == submission.ProblemId && !p.IsDeleted);
        if (problem is null)
            return Error.NotFound(ErrorCodes.Contest.ProblemNotFound, _localizer[ErrorCodes.Contest.ProblemNotFound]);

        var maxPoints = problem.Points;
        if (request.Score < 0 || request.Score > maxPoints)
            return Error.Validation(ErrorCodes.Submission.ScoreOutOfRange, _localizer[ErrorCodes.Submission.ScoreOutOfRange, maxPoints]);
        if (string.Equals(verdict, "Partial", StringComparison.OrdinalIgnoreCase) &&
            (!contest.PartialCreditEvaluation ||
             string.Equals(contest.ScoringStyle, "passfail", StringComparison.OrdinalIgnoreCase) ||
             request.Score == 0))
        {
            return Error.Validation(ErrorCodes.Submission.PartialNotAllowed, _localizer[ErrorCodes.Submission.PartialNotAllowed]);
        }

        submission.Verdict = verdict;
        submission.Score = ContestStatusRules.ComputeSubmissionScore(contest.ScoringStyle, verdict, request.Score, maxPoints);
        submission.RuntimeMs = Math.Max(0, request.RuntimeMs);
        submission.UpdatedAt = DateTime.UtcNow;
        submission.UpdatedBy = _userContext.UserId;

        // Save inside the open transaction so the standings query includes this evaluation.
        await _submissions.SaveChangesAsync(cancellationToken);

        // Recalculate participant's total score (best score per problem) and penalty seconds per contest ScoringStyle.
        await ContestStandingsHelper.RecalculateParticipantStandingsAsync(
            _submissions.Get(),
            contest,
            participant,
            cancellationToken);
        participant.UpdatedAt = DateTime.UtcNow;
        participant.UpdatedBy = _userContext.UserId;
        await _submissions.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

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
