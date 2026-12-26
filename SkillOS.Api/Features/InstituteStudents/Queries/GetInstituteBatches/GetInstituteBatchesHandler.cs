using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteBatches;

public class GetInstituteBatchesHandler : IRequestHandler<GetInstituteBatchesQuery, ErrorOr<GetInstituteBatchesResponseDto>>
{
    private readonly IUniversityRepository _universityRepository;
    private readonly ICohortRepository _cohortRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetInstituteBatchesHandler(
        IUniversityRepository universityRepository,
        ICohortRepository cohortRepository,
        ILearnerRepository learnerRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _universityRepository = universityRepository;
        _cohortRepository = cohortRepository;
        _learnerRepository = learnerRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<GetInstituteBatchesResponseDto>> Handle(
        GetInstituteBatchesQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        var effectiveUniversityId = tenant.IsSuperAdmin
            ? (request.UniversityId ?? tenant.UniversityId)
            : tenant.UniversityId;

        if (!effectiveUniversityId.HasValue || effectiveUniversityId.Value == Guid.Empty)
        {
            return Error.Validation(
                ErrorCodes.Validation.Required,
                _localizer[ErrorCodes.Validation.Required, "universityId"]);
        }

        // 1. Resolve target University
        var university = await _universityRepository.Get()
            .Where(u => !u.IsDeleted && u.Id == effectiveUniversityId.Value)
            .FirstOrDefaultAsync(cancellationToken);

        if (university == null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "No university found for the current institute administrator.");
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(university.Id, cancellationToken);

        // 2. Fetch configured cohorts from tbl_cohorts
        var cohortsQuery = _cohortRepository.Get()
            .Where(c => c.UniversityId == university.Id && !c.IsDeleted && c.IsActive &&
                c.Status != CohortStatus.Cancelled &&
                c.Status != CohortStatus.Completed);

        if (batchScope.IsBatchScoped)
        {
            cohortsQuery = cohortsQuery.Where(c => batchScope.AssignedCohortIds.Contains(c.Id));
        }

        var configuredCohorts = await cohortsQuery
            .OrderBy(c => c.Name)
            .ToListAsync(cancellationToken);

        // 3. Count enrolled learners per cohort
        var enrolledLearnerCounts = await _learnerRepository.Get()
            .Where(l => l.UniversityId == university.Id && l.CohortId != null && !l.IsDeleted)
            .GroupBy(l => l.CohortId!.Value)
            .Select(g => new { CohortId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        // 4. Count pending invitations per cohort / batch
        var pendingInvitationCounts = await _studentInvitationRepository.Get()
            .Where(si => si.UniversityId == university.Id && !si.IsDeleted && si.Status == SkillOS.Domain.Enum.InvitationStatus.Pending)
            .GroupBy(si => new { si.CohortId, si.BatchName })
            .Select(g => new
            {
                CohortId = g.Key.CohortId,
                BatchName = g.Key.BatchName,
                Count = g.Count()
            })
            .ToListAsync(cancellationToken);

        var batchList = new List<BatchOptionDto>();

        // Map configured cohorts strictly from tbl_cohorts (no phantom cohorts from old strings)
        foreach (var c in configuredCohorts)
        {
            var enrolledCount = enrolledLearnerCounts
                .Where(x => x.CohortId == c.Id)
                .Sum(x => x.Count);

            var pendingCount = pendingInvitationCounts
                .Where(x => x.CohortId == c.Id || string.Equals(Normalize(x.BatchName), Normalize(c.Name), StringComparison.OrdinalIgnoreCase))
                .Sum(x => x.Count);

            var studentCount = enrolledCount + pendingCount;

            batchList.Add(new BatchOptionDto
            {
                Id = c.Id,
                Name = c.Name,
                Code = c.Code,
                StartYear = c.StartYear ?? (c.StartDate != default ? c.StartDate.Year : null),
                EndYear = c.EndYear ?? (c.EndDate != default ? c.EndDate.Year : null),
                ProgrammeId = c.ProgrammeId,
                CurrentSemester = c.CurrentSemester,
                Semesters = c.Semesters?.OrderBy(s => s).ToList() ?? new List<int>(),
                StudentCount = studentCount
            });
        }

        return new GetInstituteBatchesResponseDto
        {
            UniversityId = university.Id,
            UniversityName = university.Name,
            UniversityLogoUrl = university.LogoUrl,
            Batches = batchList.OrderByDescending(b => b.StudentCount).ThenBy(b => b.Name).ToList()
        };
    }

    private static string Normalize(string? s) =>
        s?.Replace("–", "-").Replace("—", "-").Trim() ?? string.Empty;
}
