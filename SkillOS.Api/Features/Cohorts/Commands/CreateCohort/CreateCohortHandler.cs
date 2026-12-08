using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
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

    public CreateCohortHandler(
        ICohortRepository cohortRepository,
        IProgrammeRepository programmeRepository)
    {
        _cohortRepository = cohortRepository;
        _programmeRepository = programmeRepository;
    }

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        CreateCohortCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedCode = request.Code.Trim();
        var codeExists = await _cohortRepository.Get()
            .AnyAsync(c => !c.IsDeleted && c.Code.ToLower() == normalizedCode.ToLower(), cancellationToken);
        if (codeExists)
        {
            return Error.Conflict(ErrorCodes.Cohort.CodeInUse, "Code already in use.");
        }

        if (request.CohortType == CohortType.University && request.UniversityId.HasValue && request.ProgrammeId.HasValue)
        {
            var programmeBelongs = await _programmeRepository.Get()
                .AnyAsync(p => p.Id == request.ProgrammeId.Value && p.UniversityId == request.UniversityId.Value && !p.IsDeleted, cancellationToken);
            if (!programmeBelongs)
            {
                return Error.Validation(ErrorCodes.Cohort.ProgrammeUniversityMismatch, "Programme must belong to the selected university.");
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
                return Error.Conflict(ErrorCodes.Cohort.SlugInUse, "Slug already in use.");
            }
        }

        var cohort = new Cohort
        {
            Id = Guid.CreateVersion7(),
            CohortType = request.CohortType,
            Name = request.Name.Trim(),
            Code = normalizedCode,
            Description = request.Description?.Trim(),
            StartDate = DateTime.SpecifyKind(request.StartDate, DateTimeKind.Utc),
            EndDate = DateTime.SpecifyKind(request.EndDate, DateTimeKind.Utc),
            Timezone = string.IsNullOrWhiteSpace(request.Timezone) ? "Asia/Kolkata" : request.Timezone.Trim(),
            DeliveryMode = request.DeliveryMode,
            Visibility = request.Visibility,
            MaxSeats = request.MaxSeats,
            MinSeats = request.MinSeats,
            LeadInstructorId = request.LeadInstructorId,
            Status = request.Status,
            UniversityId = request.CohortType == CohortType.University ? request.UniversityId : null,
            ProgrammeId = request.CohortType == CohortType.University ? request.ProgrammeId : null,
            StartYear = request.CohortType == CohortType.University ? request.StartYear : null,
            EndYear = request.CohortType == CohortType.University ? request.EndYear : null,
            Department = request.CohortType == CohortType.University ? request.Department?.Trim() : null,
            Section = request.CohortType == CohortType.University ? request.Section?.Trim() : null,
            CurrentSemester = request.CohortType == CohortType.University ? request.CurrentSemester : null,
            CourseId = request.CohortType == CohortType.Public ? request.CourseId : null,
            Slug = normalizedSlug,
            Price = request.CohortType == CohortType.Public ? (request.Price ?? 0) : null,
            Currency = request.CohortType == CohortType.Public ? (request.Currency?.Trim() ?? "INR") : null,
            EnrollmentOpensAt = request.CohortType == CohortType.Public && request.EnrollmentOpensAt.HasValue
                ? DateTime.SpecifyKind(request.EnrollmentOpensAt.Value, DateTimeKind.Utc)
                : null,
            EnrollmentClosesAt = request.CohortType == CohortType.Public && request.EnrollmentClosesAt.HasValue
                ? DateTime.SpecifyKind(request.EnrollmentClosesAt.Value, DateTimeKind.Utc)
                : null,
            RefundPolicy = request.CohortType == CohortType.Public ? request.RefundPolicy?.Trim() : null,
            LiveSessionLink = request.CohortType == CohortType.Public ? request.LiveSessionLink?.Trim() : null,
            CommunityLink = request.CohortType == CohortType.Public ? request.CommunityLink?.Trim() : null,
            IssueCertificate = request.CohortType == CohortType.Public && request.IssueCertificate,
            IsActive = true,
        };

        await _cohortRepository.AddAsync(cohort, cancellationToken);
        await _cohortRepository.SaveChangesAsync(cancellationToken);

        var created = await _cohortRepository.Get()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .FirstAsync(c => c.Id == cohort.Id, cancellationToken);

        return CohortMapper.ToDetailDto(created, 0, DateTime.UtcNow);
    }
}
