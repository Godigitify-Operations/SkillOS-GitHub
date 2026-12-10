using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestAnalytics;

public sealed record GetLearnerContestAnalyticsQuery(
    string? Range = null,
    string? SkillTrack = null) : IRequest<ErrorOr<LearnerContestAnalyticsDto>>;
