using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Api.Features.Cohorts.Shared;

public static class CohortMapper
{
    public static void PopulateComputedFields(Cohort cohort, CohortListItemDto dto, int enrolledCount, DateTime utcNow)
    {
        dto.EnrolledCount = enrolledCount;
        dto.SeatsLeft = cohort.MaxSeats.HasValue
            ? Math.Max(0, cohort.MaxSeats.Value - enrolledCount)
            : null;

        dto.EnrollmentState = ComputeEnrollmentState(cohort, enrolledCount, utcNow);
        dto.ProgressLabel = ComputeProgressLabel(cohort, utcNow);
    }

    public static string ComputeEnrollmentState(Cohort cohort, int enrolledCount, DateTime utcNow)
    {
        if (cohort.Status == CohortStatus.Cancelled || cohort.Status == CohortStatus.Completed)
            return "Closed";

        if (cohort.MaxSeats.HasValue && enrolledCount >= cohort.MaxSeats.Value)
            return "Full";

        if (cohort.CohortType == CohortType.Public)
        {
            if (cohort.EnrollmentOpensAt.HasValue && utcNow < cohort.EnrollmentOpensAt.Value)
                return $"Opens on {cohort.EnrollmentOpensAt.Value:dd MMM yyyy}";

            if (cohort.EnrollmentClosesAt.HasValue && utcNow > cohort.EnrollmentClosesAt.Value)
                return "Closed";

            if (cohort.Status == CohortStatus.Draft)
                return "Closed";

            return "Open";
        }

        return cohort.Status == CohortStatus.Open ? "Open" : "Closed";
    }

    public static string? ComputeProgressLabel(Cohort cohort, DateTime utcNow)
    {
        if (cohort.Status != CohortStatus.InProgress)
            return null;

        var start = cohort.StartDate.Date;
        var end = cohort.EndDate.Date;
        if (end <= start)
            return null;

        var totalDays = Math.Max(1, (end - start).Days + 1);
        var currentDay = Math.Clamp((utcNow.Date - start).Days + 1, 1, totalDays);

        if (totalDays > 28)
        {
            var totalWeeks = (int)Math.Ceiling(totalDays / 7.0);
            var currentWeek = Math.Clamp((int)Math.Ceiling(currentDay / 7.0), 1, totalWeeks);
            return $"Week {currentWeek} of {totalWeeks}";
        }

        return $"Day {currentDay} of {totalDays}";
    }

    public static CohortListItemDto ToListItemDto(Cohort cohort, int enrolledCount, DateTime utcNow)
    {
        var dto = new CohortListItemDto
        {
            Id = cohort.Id,
            CohortType = cohort.CohortType,
            Name = cohort.Name,
            Code = cohort.Code,
            Slug = cohort.Slug,
            Status = cohort.Status,
            DeliveryMode = cohort.DeliveryMode,
            Visibility = cohort.Visibility,
            StartDate = cohort.StartDate,
            EndDate = cohort.EndDate,
            Timezone = cohort.Timezone,
            UniversityId = cohort.UniversityId,
            UniversityName = cohort.University?.Name,
            ProgrammeId = cohort.ProgrammeId,
            ProgrammeName = cohort.Programme?.Name,
            Department = cohort.Department,
            Section = cohort.Section,
            CurrentSemester = cohort.CurrentSemester,
            StartYear = cohort.StartYear,
            EndYear = cohort.EndYear,
            CourseId = cohort.CourseId,
            CourseName = cohort.Course?.Name,
            Price = cohort.Price,
            Currency = cohort.Currency,
            LeadInstructorId = cohort.LeadInstructorId,
            LeadInstructorName = cohort.LeadInstructor?.Name,
            MaxSeats = cohort.MaxSeats,
            MinSeats = cohort.MinSeats,
            CreatedAt = cohort.CreatedAt,
        };

        PopulateComputedFields(cohort, dto, enrolledCount, utcNow);
        return dto;
    }

    public static CohortDetailDto ToDetailDto(Cohort cohort, int enrolledCount, DateTime utcNow)
    {
        var dto = new CohortDetailDto
        {
            Id = cohort.Id,
            CohortType = cohort.CohortType,
            Name = cohort.Name,
            Code = cohort.Code,
            Slug = cohort.Slug,
            Description = cohort.Description,
            Status = cohort.Status,
            DeliveryMode = cohort.DeliveryMode,
            Visibility = cohort.Visibility,
            StartDate = cohort.StartDate,
            EndDate = cohort.EndDate,
            Timezone = cohort.Timezone,
            UniversityId = cohort.UniversityId,
            UniversityName = cohort.University?.Name,
            ProgrammeId = cohort.ProgrammeId,
            ProgrammeName = cohort.Programme?.Name,
            Department = cohort.Department,
            Section = cohort.Section,
            CurrentSemester = cohort.CurrentSemester,
            StartYear = cohort.StartYear,
            EndYear = cohort.EndYear,
            CourseId = cohort.CourseId,
            CourseName = cohort.Course?.Name,
            Price = cohort.Price,
            Currency = cohort.Currency,
            EnrollmentOpensAt = cohort.EnrollmentOpensAt,
            EnrollmentClosesAt = cohort.EnrollmentClosesAt,
            RefundPolicy = cohort.RefundPolicy,
            LiveSessionLink = cohort.LiveSessionLink,
            CommunityLink = cohort.CommunityLink,
            IssueCertificate = cohort.IssueCertificate,
            LeadInstructorId = cohort.LeadInstructorId,
            LeadInstructorName = cohort.LeadInstructor?.Name,
            MaxSeats = cohort.MaxSeats,
            MinSeats = cohort.MinSeats,
            CreatedAt = cohort.CreatedAt,
        };

        PopulateComputedFields(cohort, dto, enrolledCount, utcNow);
        return dto;
    }
}
