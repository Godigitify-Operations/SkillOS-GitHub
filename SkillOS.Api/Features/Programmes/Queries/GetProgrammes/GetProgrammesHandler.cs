using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammes;

public class GetProgrammesHandler : IRequestHandler<GetProgrammesQuery, ErrorOr<PagedResult<ProgrammeTableRowDto>>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetProgrammesHandler(
        IProgrammeRepository programmes,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<PagedResult<ProgrammeTableRowDto>>> Handle(
        GetProgrammesQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = _programmes.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted);

        var effectiveUniversityId = tenant.IsSuperAdmin
            ? request.UniversityId
            : tenant.UniversityId;

        if (effectiveUniversityId.HasValue && effectiveUniversityId.Value != Guid.Empty)
        {
            query = query.Where(p => p.UniversityId == effectiveUniversityId.Value);
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(effectiveUniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            query = query.Where(p => batchScope.AssignedProgrammeIds.Contains(p.Id));
        }

        if (request.FieldOfStudyId.HasValue)
        {
            query = query.Where(p => p.FieldOfStudyId == request.FieldOfStudyId.Value);
        }

        if (request.Status.HasValue)
        {
            query = query.Where(p => p.Status == request.Status.Value);
        }

        if (request.ProgramMode.HasValue)
        {
            query = query.Where(p => p.ProgramMode == request.ProgramMode.Value);
        }

        if (request.EducationLevel.HasValue)
        {
            query = query.Where(p => p.EducationLevel == request.EducationLevel.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(term) ||
                (p.Code != null && p.Code.ToLower().Contains(term)) ||
                (p.DegreeAwarded != null && p.DegreeAwarded.ToLower().Contains(term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var isDesc = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        query = (request.SortBy?.Trim().ToLowerInvariant()) switch
        {
            "name" => isDesc ? query.OrderByDescending(p => p.Name) : query.OrderBy(p => p.Name),
            "code" => isDesc ? query.OrderByDescending(p => p.Code) : query.OrderBy(p => p.Code),
            "educationlevel" => isDesc ? query.OrderByDescending(p => p.EducationLevel) : query.OrderBy(p => p.EducationLevel),
            "programmode" => isDesc ? query.OrderByDescending(p => p.ProgramMode) : query.OrderBy(p => p.ProgramMode),
            "durationyears" => isDesc ? query.OrderByDescending(p => p.DurationYears) : query.OrderBy(p => p.DurationYears),
            "status" => isDesc ? query.OrderByDescending(p => p.Status) : query.OrderBy(p => p.Status),
            _ => query.OrderByDescending(p => p.CreatedAt).ThenBy(p => p.Name),
        };

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProgrammeTableRowDto
            {
                Id = p.Id,
                UniversityId = p.UniversityId,
                UniversityName = p.University != null ? p.University.Name : string.Empty,
                Name = p.Name,
                Code = p.Code,
                Slug = p.Slug,
                EducationLevel = p.EducationLevel,
                FieldOfStudyId = p.FieldOfStudyId,
                FieldOfStudyName = p.FieldOfStudy != null ? p.FieldOfStudy.Name : null,
                DurationYears = p.DurationYears,
                ProgramMode = p.ProgramMode,
                TuitionFee = p.TuitionFee,
                EligibilityCriteria = p.EligibilityCriteria,
                DegreeAwarded = p.DegreeAwarded,
                Status = p.Status,
                CoursesCount = p.ProgrammeCourses.Count(pc => !pc.IsDeleted && pc.IsActive),
                IntakesCount = p.Intakes.Count(i => !i.IsDeleted),
                CreatedAt = p.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<ProgrammeTableRowDto>
        {
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            Items = items,
        };
    }
}
