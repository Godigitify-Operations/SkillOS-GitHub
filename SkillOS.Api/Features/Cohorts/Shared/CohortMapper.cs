using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Api.Features.Cohorts.Shared;

public static class CohortMapper
{
    public const int MaxSemester = 12;

    public static List<int> NormalizeSemesters(List<int>? semesters, int? currentSemester)
    {
        if (semesters is { Count: > 0 })
        {
            return semesters.Distinct().OrderBy(s => s).ToList();
        }

        return currentSemester.HasValue ? new List<int> { currentSemester.Value } : new List<int>();
    }

    public static int? GetCurrentSemester(List<int> normalizedSemesters) =>
        normalizedSemesters.Count > 0 ? normalizedSemesters[^1] : null;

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

    private static void PopulateBaseFields(Cohort cohort, CohortListItemDto dto)
    {
        dto.Id = cohort.Id;
        dto.CohortType = cohort.CohortType;
        dto.Name = cohort.Name;
        dto.Code = cohort.Code;
        dto.Slug = cohort.Slug;
        dto.Status = cohort.Status;
        dto.DeliveryMode = cohort.DeliveryMode;
        dto.Visibility = cohort.Visibility;
        dto.StartDate = cohort.StartDate;
        dto.EndDate = cohort.EndDate;
        dto.Timezone = cohort.Timezone;
        dto.UniversityId = cohort.UniversityId;
        dto.UniversityName = cohort.University?.Name;
        dto.ProgrammeId = cohort.ProgrammeId;
        dto.ProgrammeName = cohort.Programme?.Name;
        dto.ProgrammeCode = cohort.Programme?.Code;
        dto.Department = cohort.Department;
        dto.Section = cohort.Section;
        var semesters = cohort.Semesters is { Count: > 0 }
            ? cohort.Semesters.Distinct().OrderBy(s => s).ToList()
            : (cohort.CurrentSemester.HasValue ? new List<int> { cohort.CurrentSemester.Value } : new List<int>());
        dto.Semesters = semesters;
        dto.CurrentSemester = cohort.CurrentSemester ?? (semesters.Count > 0 ? semesters[0] : null);
        dto.StartYear = cohort.StartYear;
        dto.EndYear = cohort.EndYear;
        dto.CourseId = cohort.CourseId;
        dto.CourseName = cohort.Course?.Name;
        dto.Price = cohort.Price;
        dto.Currency = cohort.Currency;
        dto.LeadInstructorId = cohort.LeadInstructorId;
        dto.LeadInstructorName = cohort.LeadInstructor?.Name;
        dto.MaxSeats = cohort.MaxSeats;
        dto.MinSeats = cohort.MinSeats;
        dto.CreatedAt = cohort.CreatedAt;
    }

    public static CohortListItemDto ToListItemDto(Cohort cohort, int enrolledCount, DateTime utcNow)
    {
        var dto = new CohortListItemDto();
        PopulateBaseFields(cohort, dto);
        PopulateComputedFields(cohort, dto, enrolledCount, utcNow);
        return dto;
    }

    public static CohortDetailDto ToDetailDto(Cohort cohort, int enrolledCount, DateTime utcNow)
    {
        var dto = new CohortDetailDto
        {
            Description = cohort.Description,
            EnrollmentOpensAt = cohort.EnrollmentOpensAt,
            EnrollmentClosesAt = cohort.EnrollmentClosesAt,
            RefundPolicy = cohort.RefundPolicy,
            LiveSessionLink = cohort.LiveSessionLink,
            CommunityLink = cohort.CommunityLink,
            IssueCertificate = cohort.IssueCertificate,
        };

        PopulateBaseFields(cohort, dto);
        PopulateComputedFields(cohort, dto, enrolledCount, utcNow);
        return dto;
    }
}
