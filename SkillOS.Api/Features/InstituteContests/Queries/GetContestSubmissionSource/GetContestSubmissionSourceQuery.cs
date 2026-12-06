using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestSubmissionSource;

public sealed record ContestSubmissionSourceDto(Guid SubmissionId, string SourceCode);

public sealed record GetContestSubmissionSourceQuery(
    string Slug,
    Guid SubmissionId) : IRequest<ErrorOr<ContestSubmissionSourceDto>>;

public sealed class GetContestSubmissionSourceHandler
    : IRequestHandler<GetContestSubmissionSourceQuery, ErrorOr<ContestSubmissionSourceDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IUserRepository _users;
    private readonly UserContext _userContext;

    public GetContestSubmissionSourceHandler(
        ApplicationDbContext dbContext,
        IUserRepository users,
        UserContext userContext)
    {
        _dbContext = dbContext;
        _users = users;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestSubmissionSourceDto>> Handle(
        GetContestSubmissionSourceQuery request,
        CancellationToken cancellationToken)
    {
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
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Contest not found.");
        }

        var submission = await _dbContext.InstituteContestSubmissions
            .AsNoTracking()
            .Where(s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted)
            .Select(s => new { s.Id, s.SourceCode })
            .FirstOrDefaultAsync(cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "Submission not found.");
        }

        return new ContestSubmissionSourceDto(submission.Id, submission.SourceCode);
    }
}
