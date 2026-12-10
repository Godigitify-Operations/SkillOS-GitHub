using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Commands.CreateCohort;

public class CreateCohortCommand : IRequest<ErrorOr<CohortDetailDto>>
{
    public CohortType CohortType { get; set; } = CohortType.University;
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Timezone { get; set; } = "Asia/Kolkata";
    public CohortDeliveryMode DeliveryMode { get; set; } = CohortDeliveryMode.Online;
    public CohortVisibility Visibility { get; set; } = CohortVisibility.Private;
    public int? MaxSeats { get; set; }
    public int? MinSeats { get; set; }
    public Guid? LeadInstructorId { get; set; }
    public CohortStatus Status { get; set; } = CohortStatus.Draft;

    // University fields
    public Guid? UniversityId { get; set; }
    public int? ProgrammeId { get; set; }
    public int? StartYear { get; set; }
    public int? EndYear { get; set; }
    public string? Department { get; set; }
    public string? Section { get; set; }
    public int? CurrentSemester { get; set; }
    public List<int>? Semesters { get; set; }

    // Public fields
    public Guid? CourseId { get; set; }
    public string? Slug { get; set; }
    public decimal? Price { get; set; }
    public string? Currency { get; set; } = "INR";
    public DateTime? EnrollmentOpensAt { get; set; }
    public DateTime? EnrollmentClosesAt { get; set; }
    public string? RefundPolicy { get; set; }
    public string? LiveSessionLink { get; set; }
    public string? CommunityLink { get; set; }
    public bool IssueCertificate { get; set; }
}
