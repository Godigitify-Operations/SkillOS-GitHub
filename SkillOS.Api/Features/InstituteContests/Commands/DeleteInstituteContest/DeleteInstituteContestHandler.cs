using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.DeleteInstituteContest;

public sealed class DeleteInstituteContestHandler
    : IRequestHandler<DeleteInstituteContestCommand, ErrorOr<Success>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IUserRepository _users;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public DeleteInstituteContestHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteInstituteContestCommand request,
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
            .AsTracking()
            .FirstOrDefaultAsync(
                c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted,
                cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        await _contests.SoftDeleteAsync(contest, cancellationToken);
        return Result.Success;
    }
}
