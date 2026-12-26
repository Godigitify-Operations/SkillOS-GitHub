using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.CreateCohort;

public class CreateCohortHandler : IRequestHandler<CreateCohortCommand, ErrorOr<CohortDetailDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly IProgrammeRepository _programmeRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public CreateCohortHandler(
        ICohortRepository cohortRepository,
        IProgrammeRepository programmeRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _programmeRepository = programmeRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        CreateCohortCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        // Every caller is pinned to one university, so only University cohorts in that
        // university can be created here; public cohorts have no institute to belong to.
        if (request.CohortType != CohortType.University)
        {
            return Error.Forbidden(
                ErrorCodes.Contest.AccountNotAssociatedWithInstitute,
                _localizer[ErrorCodes.Contest.AccountNotAssociatedWithInstitute]);
        }

        if (request.UniversityId.HasValue && request.UniversityId.Value != scopedUniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Contest.AccountNotAssociatedWithInstitute,
                _localizer[ErrorCodes.Contest.AccountNotAssociatedWithInstitute]);
        }

        var normalizedCode = request.Code.Trim();
        Guid? targetUniversityId = scopedUniversityId;
        var codeExists = await _cohortRepository.Get()
            .AnyAsync(c => !c.IsDeleted && c.UniversityId == targetUniversityId && c.Code.ToLower() == normalizedCode.ToLower(), cancellationToken);
        if (codeExists)
        {
            return Error.Conflict(ErrorCodes.Cohort.CodeInUse, _localizer[ErrorCodes.Cohort.CodeInUse]);
        }

        if (request.CohortType == CohortType.University && targetUniversityId.HasValue && request.ProgrammeId.HasValue)
        {
            var programme = await _programmeRepository.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == request.ProgrammeId.Value && p.UniversityId == targetUniversityId.Value && !p.IsDeleted, cancellationToken);
            if (programme == null)
            {
                return Error.Validation(ErrorCodes.Cohort.ProgrammeUniversityMismatch, _localizer[ErrorCodes.Cohort.ProgrammeUniversityMismatch]);
            }
            if (programme.Status != ProgrammeStatus.Active)
            {
                return Error.Validation("Cohort.ProgrammeNotActive", "Select an active programme before creating a batch.");
            }
            var maxProgrammeSemesters = programme.DurationYears.HasValue
                ? Math.Clamp((int)Math.Ceiling(programme.DurationYears.Value * 2m), 1, CohortMapper.MaxSemester)
                : CohortMapper.MaxSemester;
            if ((request.CurrentSemester.HasValue && request.CurrentSemester.Value > maxProgrammeSemesters) ||
                (request.Semesters != null && request.Semesters.Any(s => s > maxProgrammeSemesters)))
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRange,
                    $"Selected semesters cannot exceed {maxProgrammeSemesters} for a {programme.DurationYears:0.#}-year programme.");
            }
        }

        string? normalizedSlug = null;
        if (request.CohortType == CohortType.Public && !string.IsNullOrWhiteSpace(request.Slug))
        {
            normalizedSlug = request.Slug.Trim().ToLowerInvariant();
            var slugExists = await _cohortRepository.Get()
                .AnyAsync(c => !c.IsDeleted && c.Slug != null && c.Slug.ToLower() == normalizedSlug, cancellationToken);
            if (slugExists)
            {
                return Error.Conflict(ErrorCodes.Cohort.SlugInUse, _localizer[ErrorCodes.Cohort.SlugInUse]);
            }
        }

        var normalizedSemesters = request.CohortType == CohortType.University
            ? CohortMapper.NormalizeSemesters(request.Semesters, request.CurrentSemester)
            : new List<int>();

        var cohort = new Cohort
        {
            Id = Guid.CreateVersion7(),
            CohortType = request.CohortType,
            Name = request.Name.Trim(),
            Code = normalizedCode,
            Description = request.Description?.Trim(),
            StartDate = NormalizeUtc(request.StartDate),
            EndDate = NormalizeUtc(request.EndDate),
            Timezone = string.IsNullOrWhiteSpace(request.Timezone) ? "Asia/Kolkata" : request.Timezone.Trim(),
            DeliveryMode = request.DeliveryMode,
            Visibility = request.Visibility,
            MaxSeats = request.MaxSeats,
            MinSeats = request.MinSeats,
            LeadInstructorId = request.LeadInstructorId,
            Status = request.Status,
            UniversityId = targetUniversityId,
            ProgrammeId = request.CohortType == CohortType.University ? request.ProgrammeId : null,
            StartYear = request.CohortType == CohortType.University ? request.StartYear : null,
            EndYear = request.CohortType == CohortType.University ? request.EndYear : null,
            Department = request.CohortType == CohortType.University ? request.Department?.Trim() : null,
            Section = request.CohortType == CohortType.University ? request.Section?.Trim() : null,
            Semesters = normalizedSemesters,
            CurrentSemester = CohortMapper.GetCurrentSemester(normalizedSemesters),
            CourseId = request.CohortType == CohortType.Public ? request.CourseId : null,
            Slug = normalizedSlug,
            Price = request.CohortType == CohortType.Public ? (request.Price ?? 0) : null,
            Currency = request.CohortType == CohortType.Public ? (request.Currency?.Trim() ?? "INR") : null,
            EnrollmentOpensAt = request.CohortType == CohortType.Public && request.EnrollmentOpensAt.HasValue
                ? NormalizeUtc(request.EnrollmentOpensAt.Value)
                : null,
            EnrollmentClosesAt = request.CohortType == CohortType.Public && request.EnrollmentClosesAt.HasValue
                ? NormalizeUtc(request.EnrollmentClosesAt.Value)
                : null,
            RefundPolicy = request.CohortType == CohortType.Public ? request.RefundPolicy?.Trim() : null,
            LiveSessionLink = request.CohortType == CohortType.Public ? request.LiveSessionLink?.Trim() : null,
            CommunityLink = request.CohortType == CohortType.Public ? request.CommunityLink?.Trim() : null,
            IssueCertificate = request.CohortType == CohortType.Public && request.IssueCertificate,
            IsActive = true,
        };

        await _cohortRepository.AddAsync(cohort, cancellationToken);

        var created = await _cohortRepository.Get()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .FirstAsync(c => c.Id == cohort.Id, cancellationToken);

        return CohortMapper.ToDetailDto(created, 0, DateTime.UtcNow);
    }

    private static DateTime NormalizeUtc(DateTime dt) =>
        dt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(dt, DateTimeKind.Utc)
            : dt.ToUniversalTime();
}
