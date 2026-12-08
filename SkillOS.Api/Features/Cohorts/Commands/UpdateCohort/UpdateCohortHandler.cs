using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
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

    public UpdateCohortHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        IProgrammeRepository programmeRepository)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _programmeRepository = programmeRepository;
    }

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        UpdateCohortCommand request,
        CancellationToken cancellationToken)
    {
        var cohort = await _cohortRepository.Get()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, "Cohort not found.");
        }

        var normalizedCode = request.Code.Trim();
        var codeExists = await _cohortRepository.Get()
            .AnyAsync(c => !c.IsDeleted && c.Id != cohort.Id && c.Code.ToLower() == normalizedCode.ToLower(), cancellationToken);
        if (codeExists)
        {
            return Error.Conflict(ErrorCodes.Cohort.CodeInUse, "Code already in use.");
        }

        if (cohort.CohortType == CohortType.University)
        {
            if (!request.UniversityId.HasValue)
                return Error.Validation(ErrorCodes.Cohort.UniversityRequired, "University is required for university cohorts.");
            if (!request.ProgrammeId.HasValue)
                return Error.Validation(ErrorCodes.Cohort.ProgrammeRequired, "Programme is required for university cohorts.");

            var programmeBelongs = await _programmeRepository.Get()
                .AnyAsync(p => p.Id == request.ProgrammeId.Value && p.UniversityId == request.UniversityId.Value && !p.IsDeleted, cancellationToken);
            if (!programmeBelongs)
                return Error.Validation(ErrorCodes.Cohort.ProgrammeUniversityMismatch, "Programme must belong to the selected university.");

            cohort.UniversityId = request.UniversityId;
            cohort.ProgrammeId = request.ProgrammeId;
            cohort.StartYear = request.StartYear;
            cohort.EndYear = request.EndYear;
            cohort.Department = request.Department?.Trim();
            cohort.Section = request.Section?.Trim();
            cohort.CurrentSemester = request.CurrentSemester;
        }
        else
        {
            if (!request.CourseId.HasValue)
                return Error.Validation(ErrorCodes.Cohort.CourseRequired, "Course is required for public cohorts.");
            if (string.IsNullOrWhiteSpace(request.Slug))
                return Error.Validation(ErrorCodes.Cohort.SlugRequired, "URL slug is required for public cohorts.");
            if (!request.EnrollmentOpensAt.HasValue || !request.EnrollmentClosesAt.HasValue)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentWindowRequired, "Enrollment open and close dates are required.");
            if (request.EnrollmentClosesAt.Value < request.EnrollmentOpensAt.Value)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentWindowInvalid, "Enrollment close must be on or after enrollment opens.");
            if (request.EnrollmentClosesAt.Value >= request.StartDate)
                return Error.Validation(ErrorCodes.Cohort.EnrollmentClosesAfterStart, "Enrollment must close before the cohort starts.");

            var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
            var slugExists = await _cohortRepository.Get()
                .AnyAsync(c => !c.IsDeleted && c.Id != cohort.Id && c.Slug != null && c.Slug.ToLower() == normalizedSlug, cancellationToken);
            if (slugExists)
                return Error.Conflict(ErrorCodes.Cohort.SlugInUse, "Slug already in use.");

            cohort.CourseId = request.CourseId;
            cohort.Slug = normalizedSlug;
            cohort.Price = request.Price ?? 0;
            cohort.Currency = string.IsNullOrWhiteSpace(request.Currency) ? "INR" : request.Currency.Trim();
            cohort.EnrollmentOpensAt = DateTime.SpecifyKind(request.EnrollmentOpensAt.Value, DateTimeKind.Utc);
            cohort.EnrollmentClosesAt = DateTime.SpecifyKind(request.EnrollmentClosesAt.Value, DateTimeKind.Utc);
            cohort.RefundPolicy = request.RefundPolicy?.Trim();
            cohort.LiveSessionLink = request.LiveSessionLink?.Trim();
            cohort.CommunityLink = request.CommunityLink?.Trim();
            cohort.IssueCertificate = request.IssueCertificate;
        }

        cohort.Name = request.Name.Trim();
        cohort.Code = normalizedCode;
        cohort.Description = request.Description?.Trim();
        cohort.StartDate = DateTime.SpecifyKind(request.StartDate, DateTimeKind.Utc);
        cohort.EndDate = DateTime.SpecifyKind(request.EndDate, DateTimeKind.Utc);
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
}
