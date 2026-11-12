using System;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Learners.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Learners.Commands;

public class SaveLearnerOnboardingHandler : IRequestHandler<SaveLearnerOnboardingCommand, ErrorOr<LearnerOnboardingResponse>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<SaveLearnerOnboardingHandler> _logger;

    public SaveLearnerOnboardingHandler(
        ApplicationDbContext dbContext,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<SaveLearnerOnboardingHandler> logger)
    {
        _dbContext = dbContext;
        _userContext = userContext;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<LearnerOnboardingResponse>> Handle(
        SaveLearnerOnboardingCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        // Enforce the role even when a learner profile already exists. Role removal must revoke
        // access to this learner-only endpoint, not merely prevent creating a new profile.
        var isLearner = await _dbContext.UserRoles
            .AnyAsync(ur => ur.UserId == userId && ur.RoleId == SystemRoles.Learner, cancellationToken);

        if (!isLearner)
        {
            _logger.LogWarning("SaveLearnerOnboarding: User {UserId} is not in the Learner role and cannot access a learner profile.", userId);
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var learner = await _dbContext.Learners
            .Include(l => l.Course)
            .Include(l => l.Institution)
            .Include(l => l.TargetRole)
            .FirstOrDefaultAsync(l => l.UserId == userId, cancellationToken);

        if (learner == null)
        {
            learner = new Learner
            {
                Id = Guid.CreateVersion7(),
                UserId = userId,
            };
            await _dbContext.Learners.AddAsync(learner, cancellationToken);
        }

        // 1. Stage
        if (!string.IsNullOrWhiteSpace(request.Stage))
        {
            var stage = request.Stage.Trim();
            if (stage.Equals("Other", StringComparison.OrdinalIgnoreCase))
            {
                learner.EducationStage = "Other";
                if (request.CustomStage != null)
                {
                    learner.CustomEducationStage = !string.IsNullOrWhiteSpace(request.CustomStage)
                        ? request.CustomStage.Trim()
                        : null;
                }
            }
            else if (SaveLearnerOnboardingValidator.AllowedStages.Contains(stage))
            {
                learner.EducationStage = stage;
                learner.CustomEducationStage = null;
            }
            else
            {
                // Custom or non-standard stage value sent directly in Stage field
                learner.EducationStage = "Other";
                learner.CustomEducationStage = stage;
            }
        }
        else if (request.CustomStage != null)
        {
            learner.CustomEducationStage = !string.IsNullOrWhiteSpace(request.CustomStage)
                ? request.CustomStage.Trim()
                : null;
        }

        // 2. Course
        if (request.Course != null)
        {
            var courseName = request.Course.Trim();
            if (string.IsNullOrEmpty(courseName))
            {
                learner.CourseId = null;
                learner.Course = null;
                learner.CustomCourse = null;
            }
            else
            {
                var normalizedCourse = courseName.Replace("&", "and").ToLower();
                var matchedCourse = await _dbContext.Courses
                    .FirstOrDefaultAsync(c => c.Name.ToLower() == courseName.ToLower() ||
                                              (c.Code != null && c.Code.ToLower() == courseName.ToLower()) ||
                                              c.Name.ToLower().Replace("&", "and") == normalizedCourse, cancellationToken);
                if (matchedCourse != null)
                {
                    learner.CourseId = matchedCourse.Id;
                    learner.Course = matchedCourse;
                    learner.CustomCourse = null;
                }
                else
                {
                    learner.CourseId = null;
                    learner.Course = null;
                    learner.CustomCourse = courseName;
                }
            }
        }

        // 3. Institution (allows explicit clearing to null)
        if (request.Institution != null)
        {
            var instName = request.Institution.Trim();
            if (string.IsNullOrEmpty(instName))
            {
                learner.InstitutionId = null;
                learner.Institution = null;
                learner.CustomInstitution = null;
            }
            else
            {
                var normalizedInst = instName.ToLower();
                var matchedInst = await _dbContext.Institutions
                    .FirstOrDefaultAsync(i => i.Name.ToLower() == normalizedInst ||
                                              (i.ShortName != null && i.ShortName.ToLower() == normalizedInst) ||
                                              (i.ShortName != null && (i.ShortName + " (" + i.Name + ")").ToLower() == normalizedInst) ||
                                              (i.Aliases != null && i.Aliases.ToLower().Contains(normalizedInst)), cancellationToken);
                if (matchedInst != null)
                {
                    learner.InstitutionId = matchedInst.Id;
                    learner.Institution = matchedInst;
                    learner.CustomInstitution = null;
                }
                else
                {
                    learner.InstitutionId = null;
                    learner.Institution = null;
                    learner.CustomInstitution = instName;
                }
            }
        }

        // 4. Target Role
        if (request.TargetRole != null)
        {
            var roleTitle = request.TargetRole.Trim();
            if (string.IsNullOrEmpty(roleTitle))
            {
                learner.TargetRoleId = null;
                learner.TargetRole = null;
                learner.CustomRole = null;
            }
            else
            {
                var matchedRole = await _dbContext.TechRoles
                    .FirstOrDefaultAsync(r => r.Title.ToLower() == roleTitle.ToLower(), cancellationToken);
                if (matchedRole != null)
                {
                    learner.TargetRoleId = matchedRole.Id;
                    learner.TargetRole = matchedRole;
                    learner.CustomRole = null;
                }
                else
                {
                    learner.TargetRoleId = null;
                    learner.TargetRole = null;
                    learner.CustomRole = roleTitle;
                }
            }
        }

        // 5. Language
        if (!string.IsNullOrWhiteSpace(request.Language))
        {
            learner.LearningLanguage = request.Language.Trim();
        }

        // 6. Skills
        if (request.Skills != null)
        {
            var cleanSkills = request.Skills
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            learner.Skills = cleanSkills.Count > 0 ? string.Join(", ", cleanSkills) : null;
        }

        // 7. Assessment Status
        if (!string.IsNullOrWhiteSpace(request.AssessmentStatus))
        {
            learner.AssessmentStatus = request.AssessmentStatus.Trim();
        }

        // 8. Completion
        if (request.IsComplete == true)
        {
            learner.OnboardingCompletedAt ??= DateTime.UtcNow;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Saved onboarding profile for learner user {UserId}", userId);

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
