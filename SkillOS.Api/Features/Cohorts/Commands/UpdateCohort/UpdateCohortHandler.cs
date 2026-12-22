using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohort;

public class UpdateCohortHandler : IRequestHandler<UpdateCohortCommand, ErrorOr<CohortDetailDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly IProgrammeRepository _programmeRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public UpdateCohortHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        IProgrammeRepository programmeRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _programmeRepository = programmeRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        UpdateCohortCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var cohort = await _cohortRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (request.UniversityId.HasValue && request.UniversityId.Value != scopedUniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Contest.AccountNotAssociatedWithInstitute,
                _localizer[ErrorCodes.Contest.AccountNotAssociatedWithInstitute]);
        }

        var normalizedCode = request.Code.Trim();
        var codeExists = await _cohortRepository.Get()
            .AnyAsync(c => !c.IsDeleted && c.Id != cohort.Id && c.UniversityId == cohort.UniversityId && c.Code.ToLower() == normalizedCode.ToLower(), cancellationToken);
        if (codeExists)
        {
            return Error.Conflict(ErrorCodes.Cohort.CodeInUse, _localizer[ErrorCodes.Cohort.CodeInUse]);
        }

        if (cohort.CohortType == CohortType.University)
        {
            Guid? targetUniversityId = scopedUniversityId;
            if (!request.ProgrammeId.HasValue)
                return Error.Validation(ErrorCodes.Cohort.ProgrammeRequired, _localizer[ErrorCodes.Cohort.ProgrammeRequired]);

            var programmeBelongs = await _programmeRepository.Get()
                .AnyAsync(p => p.Id == request.ProgrammeId.Value && p.UniversityId == targetUniversityId.Value && !p.IsDeleted, cancellationToken);
            if (!programmeBelongs)
                return Error.Validation(ErrorCodes.Cohort.ProgrammeUniversityMismatch, _localizer[ErrorCodes.Cohort.ProgrammeUniversityMismatch]);

            cohort.UniversityId = targetUniversityId;
            cohort.ProgrammeId = request.ProgrammeId;
            cohort.StartYear = request.StartYear;
            cohort.EndYear = request.EndYear;
            cohort.Department = request.Department?.Trim();
            cohort.Section = request.Section?.Trim();
            var normalizedSemesters = CohortMapper.NormalizeSemesters(request.Semesters, request.CurrentSemester);
            cohort.Semesters = normalizedSemesters;
            cohort.CurrentSemester = CohortMapper.GetCurrentSemester(normalizedSemesters);
        }
        else
        {
            if (!request.CourseId.HasValue)
                return Error.Validation(ErrorCodes.Cohort.CourseRequired, _localizer[ErrorCodes.Cohort.CourseRequired]);
            if (string.IsNullOrWhiteSpace(request.Slug))
                return Error.Validation(ErrorCodes.Cohort.SlugRequired, _localizer[ErrorCodes.Cohort.SlugRequired]);
            if (!request.EnrollmentOpensAt.HasValue || !request.EnrollmentClosesAt.HasValue)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentWindowRequired, _localizer[ErrorCodes.Cohort.EnrollmentWindowRequired]);
            if (request.EnrollmentClosesAt.Value < request.EnrollmentOpensAt.Value)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentWindowInvalid, _localizer[ErrorCodes.Cohort.EnrollmentWindowInvalid]);
            if (request.EnrollmentClosesAt.Value >= request.StartDate)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentClosesAfterStart, _localizer[ErrorCodes.Cohort.EnrollmentClosesAfterStart]);

            var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
            var slugExists = await _cohortRepository.Get()
                .AnyAsync(c => !c.IsDeleted && c.Id != cohort.Id && c.Slug != null && c.Slug.ToLower() == normalizedSlug, cancellationToken);
            if (slugExists)
                return Error.Conflict(ErrorCodes.Cohort.SlugInUse, _localizer[ErrorCodes.Cohort.SlugInUse]);

            cohort.CourseId = request.CourseId;
            cohort.Slug = normalizedSlug;
            cohort.Price = request.Price ?? 0;
            cohort.Currency = string.IsNullOrWhiteSpace(request.Currency) ? "INR" : request.Currency.Trim();
            cohort.EnrollmentOpensAt = NormalizeUtc(request.EnrollmentOpensAt.Value);
            cohort.EnrollmentClosesAt = NormalizeUtc(request.EnrollmentClosesAt.Value);
            cohort.RefundPolicy = request.RefundPolicy?.Trim();
            cohort.LiveSessionLink = request.LiveSessionLink?.Trim();
            cohort.CommunityLink = request.CommunityLink?.Trim();
            cohort.IssueCertificate = request.IssueCertificate;
        }

        cohort.Name = request.Name.Trim();
        cohort.Code = normalizedCode;
        cohort.Description = request.Description?.Trim();
        cohort.StartDate = NormalizeUtc(request.StartDate);
        cohort.EndDate = NormalizeUtc(request.EndDate);
        cohort.Timezone = string.IsNullOrWhiteSpace(request.Timezone) ? "Asia/Kolkata" : request.Timezone.Trim();
        cohort.DeliveryMode = request.DeliveryMode;
        cohort.Visibility = request.Visibility;
        cohort.MaxSeats = request.MaxSeats;
        cohort.MinSeats = request.MinSeats;
        cohort.LeadInstructorId = request.LeadInstructorId;
        cohort.Status = request.Status;

        await _cohortRepository.SaveChangesAsync(cancellationToken);

        var updated = await _cohortRepository.Get()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .FirstAsync(c => c.Id == cohort.Id, cancellationToken);

        var enrolledCount = await _memberRepository.Get()
            .CountAsync(m => m.CohortId == cohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        return CohortMapper.ToDetailDto(updated, enrolledCount, DateTime.UtcNow);
    }

    private static DateTime NormalizeUtc(DateTime dt) =>
        dt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(dt, DateTimeKind.Utc)
            : dt.ToUniversalTime();
}
