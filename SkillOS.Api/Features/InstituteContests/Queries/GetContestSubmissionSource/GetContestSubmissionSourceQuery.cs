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
    Guid SubmissionId,
    Guid? ContestId = null) : IRequest<ErrorOr<ContestSubmissionSourceDto>>;

public sealed class GetContestSubmissionSourceHandler
    : IRequestHandler<GetContestSubmissionSourceQuery, ErrorOr<ContestSubmissionSourceDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestSubmissionSourceHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestSubmissionSourceDto>> Handle(
        GetContestSubmissionSourceQuery request,
        CancellationToken cancellationToken)
    {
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
            _contests.Get().AsNoTracking(),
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
