using System;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Queries.GetLearnerOnboarding;

public class GetLearnerOnboardingHandler : IRequestHandler<GetLearnerOnboardingQuery, ErrorOr<LearnerOnboardingResponse>>
{
    private readonly IUserRoleRepository _userRoles;
    private readonly ILearnerRepository _learners;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetLearnerOnboardingHandler(
        IUserRoleRepository userRoles,
        ILearnerRepository learners,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _userRoles = userRoles;
        _learners = learners;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<LearnerOnboardingResponse>> Handle(
        GetLearnerOnboardingQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var isLearner = await _userRoles.Get()
            .AnyAsync(ur => ur.UserId == userId && ur.RoleId == SystemRoles.Learner, cancellationToken);

        if (!isLearner)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var learner = await _learners.Get()
            .AsNoTracking()
            .Include(l => l.Course)
            .Include(l => l.Institution)
            .Include(l => l.University)
            .Include(l => l.TargetRole)
            .FirstOrDefaultAsync(l => l.UserId == userId, cancellationToken);

        if (learner == null)
        {
            return new LearnerOnboardingResponse
            {
                IsComplete = false,
            };
        }

        return new LearnerOnboardingResponse
        {
            Stage = learner.EducationStage,
            CustomStage = learner.CustomEducationStage,
            Course = learner.Course?.Name ?? learner.CustomCourse,
            Institution = learner.Institution?.GetEntityName() ?? learner.Institution?.Name ?? learner.CustomInstitution,
            UniversityId = learner.UniversityId,
            UniversityName = learner.University?.Name,
            CohortId = learner.CohortId,
            TargetRole = learner.TargetRole?.Title ?? learner.CustomRole ?? learner.TargetRoles?.FirstOrDefault(),
            TargetRoles = learner.TargetRoles != null && learner.TargetRoles.Count > 0
                ? learner.TargetRoles.ToList()
                : (!string.IsNullOrEmpty(learner.TargetRole?.Title ?? learner.CustomRole)
                    ? new List<string> { (learner.TargetRole?.Title ?? learner.CustomRole)! }
                    : new List<string>()),
            Language = learner.LearningLanguage,
            Skills = learner.Skills?.ToList() ?? new List<string>(),
            AssessmentStatus = learner.AssessmentStatus,
            CompletedAt = learner.OnboardingCompletedAt,
            IsComplete = learner.OnboardingCompletedAt.HasValue,
        };
    }
}
