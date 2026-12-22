using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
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
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestSubmissionSourceHandler(
        IInstituteContestRepository contests,
        IInstituteContestSubmissionRepository submissions,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _submissions = submissions;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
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
            _contests.Get().AsNoTracking().Include(c => c.Cohorts),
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
        var batchScope = await _instructorBatchScope.ResolveAsync(contest.UniversityId ?? tenant.UniversityId, cancellationToken);
        if (!InstituteContestTenantHelper.IsContestVisibleToBatchScope(contest, batchScope))
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        var submission = await _submissions.Get()
            .AsNoTracking()
            .Where(s => s.Id == request.SubmissionId && s.ContestId == contest.Id && !s.IsDeleted)
            .Select(s => new { s.Id, s.UserId, s.SourceCode })
            .FirstOrDefaultAsync(cancellationToken);

        if (submission is null)
        {
            return Error.NotFound(ErrorCodes.Contest.SubmissionNotFound, _localizer[ErrorCodes.Contest.SubmissionNotFound]);
        }

        if (batchScope.IsBatchScoped && !batchScope.AssignedLearnerUserIds.Contains(submission.UserId))
        {
            return Error.NotFound(ErrorCodes.Contest.SubmissionNotFound, _localizer[ErrorCodes.Contest.SubmissionNotFound]);
        }

        return new ContestSubmissionSourceDto(submission.Id, submission.SourceCode);
    }
}
