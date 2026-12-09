using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestProblemBank;

public sealed class GetContestProblemBankHandler
    : IRequestHandler<GetContestProblemBankQuery, ErrorOr<IReadOnlyList<ContestProblemBankItemDto>>>
{
    private readonly ICourseLabRepository _labs;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestProblemBankHandler(
        ICourseLabRepository labs,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _labs = labs;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<IReadOnlyList<ContestProblemBankItemDto>>> Handle(
        GetContestProblemBankQuery request,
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
        Guid? effectiveUniversityId = tenant.IsSuperAdmin ? request.UniversityId : tenant.UniversityId;

        var query = _labs.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted
                     && l.SubmissionType == LabSubmissionType.Code
                     && l.Module != null
                     && !l.Module.IsDeleted
                     && l.Module.Course != null
                     && !l.Module.Course.IsDeleted);

        if (effectiveUniversityId.HasValue)
        {
            var uniId = effectiveUniversityId.Value;
            query = query.Where(l =>
                !l.Module!.Course!.ProgrammeCourses.Any(pc => !pc.IsDeleted)
                || l.Module.Course.ProgrammeCourses.Any(pc =>
                    !pc.IsDeleted && pc.Programme != null && !pc.Programme.IsDeleted && pc.Programme.UniversityId == uniId));
        }
        else if (tenant.IsSuperAdmin)
        {
            query = query.Where(l => !l.Module!.Course!.ProgrammeCourses.Any(pc => !pc.IsDeleted));
        }
        else
        {
            return Array.Empty<ContestProblemBankItemDto>();
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            query = query.Where(l =>
                EF.Functions.ILike(l.Title, pattern) ||
                EF.Functions.ILike(l.LabCode, pattern));
        }

        var rows = await query
            .OrderBy(l => l.Title)
            .Take(100)
            .Select(l => new
            {
                l.Id,
                l.LabCode,
                l.Title,
                l.Category,
                l.TotalPoints,
                TestCasesCount = l.TestCases.Count(tc => !tc.IsDeleted),
                HiddenCasesCount = l.TestCases.Count(tc => !tc.IsDeleted && tc.IsHidden),
                CourseTitle = l.Module!.Course!.Title,
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(r => new ContestProblemBankItemDto(
                r.Id,
                NormalizeContestProblemCode(r.LabCode),
                r.Title,
                MapDifficulty(r.Category, r.TotalPoints),
                Math.Clamp(r.TotalPoints, 10, 500),
                r.TestCasesCount,
                r.HiddenCasesCount,
                string.IsNullOrWhiteSpace(r.CourseTitle) ? Array.Empty<string>() : new[] { r.CourseTitle }))
            .ToList();
    }

    private static string NormalizeContestProblemCode(string? labCode)
    {
        var trimmed = labCode?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(trimmed)) return "LAB";
        return trimmed.Length > 20 ? trimmed[..20] : trimmed;
    }

    private static string MapDifficulty(LabCategory category, int totalPoints)
    {
        if (category == LabCategory.Project || totalPoints >= 150) return "Hard";
        if (category == LabCategory.Practice || totalPoints >= 100) return "Medium";
        return "Easy";
    }
}
