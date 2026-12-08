using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Queries.CheckLearnersByEmail;

public class CheckLearnersByEmailQuery : IRequest<ErrorOr<List<CheckLearnerResultDto>>>
{
    public List<string> Emails { get; set; } = new();
}
