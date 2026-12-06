using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;

namespace SkillOS.Api.Features.InstituteContests.Commands.JoinContest;

public sealed record JoinContestResultDto(Guid ContestId, Guid ParticipantId, string ContestSlug, DateTime JoinedAtUtc);

public sealed record JoinContestCommand(
    string Slug,
    Guid? ContestId = null,
    string? InviteKey = null) : IRequest<ErrorOr<JoinContestResultDto>>;

public sealed class JoinContestHandler : IRequestHandler<JoinContestCommand, ErrorOr<JoinContestResultDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserContext _userContext;

    public JoinContestHandler(ApplicationDbContext dbContext, UserContext userContext)
    {
        _dbContext = dbContext;
        _userContext = userContext;
    }

    public async Task<ErrorOr<JoinContestResultDto>> Handle(JoinContestCommand request, CancellationToken cancellationToken)
    {
        var result = await ContestParticipationHelper.EnsureParticipantAsync(
            _dbContext,
            _userContext,
            request.Slug,
            request.ContestId,
            request.InviteKey,
            requireLive: true,
            cancellationToken);

        if (result.IsError)
        {
            return result.Errors;
        }

        var (contest, participant) = result.Value;
        participant.LastActiveAtUtc = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new JoinContestResultDto(contest.Id, participant.Id, contest.Slug, participant.JoinedAtUtc);
    }
}
