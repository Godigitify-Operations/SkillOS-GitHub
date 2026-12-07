using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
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
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IUserRepository _users;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestSubmissionSourceHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        IUserRepository users,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _users = users;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestSubmissionSourceDto>> Handle(
        GetContestSubmissionSourceQuery request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            _localizer,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;
        var slug = request.Slug.Trim().ToLowerInvariant();

        var contest = await _contests.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        var submission = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted)
            .Select(s => new { s.Id, s.SourceCode })
            .FirstOrDefaultAsync(cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Contest.SubmissionNotFound, _localizer[ErrorCodes.Contest.SubmissionNotFound]);
        }

        return new ContestSubmissionSourceDto(submission.Id, submission.SourceCode);
    }
}
