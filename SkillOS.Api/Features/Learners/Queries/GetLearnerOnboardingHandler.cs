using System;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Learners.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Learners.Queries;

public class GetLearnerOnboardingHandler : IRequestHandler<GetLearnerOnboardingQuery, ErrorOr<LearnerOnboardingResponse>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetLearnerOnboardingHandler(
        ApplicationDbContext dbContext,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _dbContext = dbContext;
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

        var isLearner = await _dbContext.UserRoles
            .AnyAsync(ur => ur.UserId == userId && ur.RoleId == SystemRoles.Learner, cancellationToken);

        if (!isLearner)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var learner = await _dbContext.Learners
            .AsNoTracking()
            .Include(l => l.Course)
            .Include(l => l.Institution)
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
            TargetRole = learner.TargetRole?.Title ?? learner.CustomRole,
            Language = learner.LearningLanguage,
            Skills = !string.IsNullOrWhiteSpace(learner.Skills)
                ? learner.Skills.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList()
                : new List<string>(),
            AssessmentStatus = learner.AssessmentStatus,
            CompletedAt = learner.OnboardingCompletedAt,
            IsComplete = learner.OnboardingCompletedAt.HasValue,
        };
    }
}
