using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.AdminLearners.Queries.CheckAdminLearnersByEmail;

/// <summary>
/// SuperAdmin counterpart of the cohorts check-learners query. The console has no tenant of its
/// own, so the university is the one chosen in the onboarding wizard rather than the caller's.
/// </summary>
public class CheckAdminLearnersByEmailQuery : IRequest<ErrorOr<List<CheckLearnerResultDto>>>
{
    public Guid UniversityId { get; set; }
    public List<string> Emails { get; set; } = new();
}
