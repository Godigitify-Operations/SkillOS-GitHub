using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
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
    int RuntimeMs) : IRequest<ErrorOr<ContestSubmissionRowDto>>;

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

    private readonly ApplicationDbContext _dbContext;
    private readonly IUserRepository _users;
    private readonly UserContext _userContext;

    public EvaluateContestSubmissionHandler(
        ApplicationDbContext dbContext,
        IUserRepository users,
        UserContext userContext)
    {
        _dbContext = dbContext;
        _users = users;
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
                ErrorCodes.Validation.InvalidRequest,
                "Verdict must be Accepted, Partial, Wrong Answer, or Time Limit Exceeded.");
        }

        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;
        var slug = request.Slug.Trim().ToLowerInvariant();

        var contest = await _dbContext.InstituteContests
            .AsNoTracking()
            .Include(c => c.Problems)
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Contest not found.");
        }

        var submission = await _dbContext.InstituteContestSubmissions
            .FirstOrDefaultAsync(
                s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted,
                cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Submission not found.");
        }

        var participant = await _dbContext.InstituteContestParticipants
            .FirstOrDefaultAsync(
                p => p.Id == submission.ParticipantId && p.ContestId == contest.Id && !p.IsDeleted,
                cancellationToken);

        if (participant is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Participant not found.");
        }

        var problem = contest.Problems.FirstOrDefault(p => p.Id == submission.ProblemId && !p.IsDeleted);
        var maxPoints = problem?.Points ?? 100;

        submission.Verdict = verdict;
        submission.Score = verdict == "Accepted"
            ? maxPoints
            : (verdict == "Partial" ? Math.Clamp(request.Score, 0, maxPoints) : 0);
        submission.RuntimeMs = Math.Max(0, request.RuntimeMs);

        await _dbContext.SaveChangesAsync(cancellationToken);

        // Recalculate participant's total score (best score per problem) and ICPC penalty seconds (only for solved problems, counting wrong attempts before first AC).
        var allParticipantSubs = await _dbContext.InstituteContestSubmissions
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

        participant.PenaltySeconds = acceptedPenaltySeconds + (wrongAttemptsBeforeAc * 300);
        await _dbContext.SaveChangesAsync(cancellationToken);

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
