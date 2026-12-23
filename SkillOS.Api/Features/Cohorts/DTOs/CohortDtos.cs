using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.DTOs;

public class CohortListItemDto
{
    public Guid Id { get; set; }
    public CohortType CohortType { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public CohortStatus Status { get; set; }
    public CohortDeliveryMode DeliveryMode { get; set; }
    public CohortVisibility Visibility { get; set; }

    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Timezone { get; set; } = "Asia/Kolkata";

    public Guid? UniversityId { get; set; }
    public string? UniversityName { get; set; }
    public int? ProgrammeId { get; set; }
    public string? ProgrammeName { get; set; }
    public string? ProgrammeCode { get; set; }
    public string? Department { get; set; }
    public string? Section { get; set; }
    public int? CurrentSemester { get; set; }
    public List<int> Semesters { get; set; } = new();
    public int? StartYear { get; set; }
    public int? EndYear { get; set; }

    public Guid? CourseId { get; set; }
    public string? CourseName { get; set; }
    public List<CohortCourseItemDto> Courses { get; set; } = new();
    public decimal? Price { get; set; }
    public string? Currency { get; set; }

    public Guid? LeadInstructorId { get; set; }
    public string? LeadInstructorName { get; set; }
    public int MentorCount { get; set; }

    public int? MaxSeats { get; set; }
    public int? MinSeats { get; set; }
    public int EnrolledCount { get; set; }
    public int PendingInviteCount { get; set; }
    public bool HasAttachedData { get; set; }
    public int? SeatsLeft { get; set; }
    public string EnrollmentState { get; set; } = "Open";
    public string? ProgressLabel { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CohortDetailDto : CohortListItemDto
{
    public string? Description { get; set; }
    public DateTime? EnrollmentOpensAt { get; set; }
    public DateTime? EnrollmentClosesAt { get; set; }
    public string? RefundPolicy { get; set; }
    public string? LiveSessionLink { get; set; }
    public string? CommunityLink { get; set; }
    public bool IssueCertificate { get; set; }
}

public class CohortSummaryDto
{
    public int TotalBatches { get; set; }
    public int TotalStudents { get; set; }
    public int AssignedFaculty { get; set; }
    public int ActiveSemesters { get; set; }
    public int OpenCount { get; set; }
    public int InProgressCount { get; set; }
    public int DraftCount { get; set; }
    public int CompletedCount { get; set; }
    public int CancelledCount { get; set; }
}

public class CohortListResponseDto
{
    public CohortSummaryDto Summary { get; set; } = new();
    public List<CohortListItemDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}

public class CohortMemberDto
{
    public Guid Id { get; set; }
    public Guid CohortId { get; set; }
    public Guid LearnerId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? RollNumber { get; set; }
    public string? AvatarUrl { get; set; }
    public CohortMemberStatus Status { get; set; }
    public DateTime JoinedAt { get; set; }
    public DateTime? LeftAt { get; set; }
    public string? LeftReason { get; set; }
    public Guid? TransferredToCohortId { get; set; }
    public string? TransferredToCohortName { get; set; }
    public Guid? PaymentId { get; set; }
    public bool IsPendingInvite { get; set; }
    public string? InviteStatus { get; set; }
}

public class CohortProgrammeLookupDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public decimal? DurationYears { get; set; }
    public int MaxSemesters { get; set; }
}

public class CohortUniversityLookupDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<CohortProgrammeLookupDto> Programmes { get; set; } = new();
}

public class CohortCourseItemDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public string? CourseCode { get; set; }
    public int? Semester { get; set; }
}

public class CohortCourseLookupDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Slug { get; set; }
}

public class CohortInstructorLookupDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
}

public class CohortLookupsDto
{
    public List<CohortUniversityLookupDto> Universities { get; set; } = new();
    public List<CohortCourseLookupDto> Courses { get; set; } = new();
    public List<CohortInstructorLookupDto> Instructors { get; set; } = new();
}

public class CheckLearnerResultDto
{
    public string Email { get; set; } = string.Empty;
    public bool Found { get; set; }
    public Guid? LearnerId { get; set; }
    public string? FullName { get; set; }
}

public class CohortMentorItemDto
{
    public Guid Id { get; set; }
    public Guid InstructorId { get; set; }
    public Guid? UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Title { get; set; }
    public string? AvatarUrl { get; set; }
    public bool IsLead { get; set; }
    public DateTime AssignedAt { get; set; }
}

public class MentorInvitationDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string Status { get; set; } = string.Empty;
    public int? Semester { get; set; }
    public MentorInviteDispatchStatus? DispatchStatus { get; set; }
    public string? Code { get; set; }
    public string? Message { get; set; }
    public string ActivationUrl { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CohortMentorsResponseDto
{
    public List<CohortMentorItemDto> Mentors { get; set; } = new();
    public List<MentorInvitationDto> Invitations { get; set; } = new();
}

public class InstituteMentorRowDto
{
    public string Id { get; set; } = string.Empty;
    public Guid? InstructorId { get; set; }
    public Guid CohortId { get; set; }
    public string CohortName { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public bool IsLead { get; set; }
    public string Status { get; set; } = "Assigned";
    public DateTime Date { get; set; }
}

public class GetInstituteMentorsResponseDto
{
    public List<InstituteMentorRowDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}
