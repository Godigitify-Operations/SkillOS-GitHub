using System;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Commands.SaveLearnerOnboarding;

public class SaveLearnerOnboardingHandler : IRequestHandler<SaveLearnerOnboardingCommand, ErrorOr<LearnerOnboardingResponse>>
{
    private readonly IUserRoleRepository _userRoles;
    private readonly ILearnerRepository _learners;
    private readonly ICourseRepository _courses;
    private readonly IInstitutionRepository _institutions;
    private readonly ITechRoleRepository _techRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<SaveLearnerOnboardingHandler> _logger;

    public SaveLearnerOnboardingHandler(
        IUserRoleRepository userRoles,
        ILearnerRepository learners,
        ICourseRepository courses,
        IInstitutionRepository institutions,
        ITechRoleRepository techRoles,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<SaveLearnerOnboardingHandler> logger)
    {
        _userRoles = userRoles;
        _learners = learners;
        _courses = courses;
        _institutions = institutions;
        _techRoles = techRoles;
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

        // Check the role even when a profile exists, so removing the role revokes access.
        var isLearner = await _userRoles.Get()
            .AnyAsync(ur => ur.UserId == userId && ur.RoleId == SystemRoles.Learner, cancellationToken);

        if (!isLearner)
        {
            _logger.LogWarning("SaveLearnerOnboarding: User {UserId} is not in the Learner role and cannot access a learner profile.", userId);
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var learner = await _learners.Get()
            .AsTracking()
            .Include(l => l.Course)
            .Include(l => l.Institution)
            .Include(l => l.TargetRole)
            .FirstOrDefaultAsync(l => l.UserId == userId, cancellationToken);

        string? matchedCourseName = null;
        string? matchedInstitutionName = null;
        string? matchedRoleTitle = null;

        var isNewLearner = learner == null;
        if (learner == null)
        {
            learner = new Learner
            {
                Id = Guid.CreateVersion7(),
                UserId = userId,
            };
        }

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
            else
            {
                learner.EducationStage = stage;
                learner.CustomEducationStage = null;
            }
        }
        else if (request.CustomStage != null)
        {
            learner.CustomEducationStage = !string.IsNullOrWhiteSpace(request.CustomStage)
                ? request.CustomStage.Trim()
                : null;
        }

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
                var matchedCourse = await _courses.Get()
                    .FirstOrDefaultAsync(c => c.Name.ToLower() == courseName.ToLower() ||
                                              (c.Code != null && c.Code.ToLower() == courseName.ToLower()) ||
                                              c.Name.ToLower().Replace("&", "and") == normalizedCourse, cancellationToken);
                if (matchedCourse != null)
                {
                    learner.CourseId = matchedCourse.Id;
                    learner.CustomCourse = null;
                    matchedCourseName = matchedCourse.Name;
                }
                else
                {
                    learner.CourseId = null;
                    learner.Course = null;
                    learner.CustomCourse = courseName;
                }
            }
        }

        // Institution may be explicitly cleared to null.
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
                var matchedInst = await _institutions.Get()
                    .FirstOrDefaultAsync(i => i.Name.ToLower() == normalizedInst ||
                                              (i.ShortName != null && i.ShortName.ToLower() == normalizedInst) ||
                                              (i.ShortName != null && (i.ShortName + " (" + i.Name + ")").ToLower() == normalizedInst) ||
                                              (i.Aliases != null && i.Aliases.ToLower().Contains(normalizedInst)), cancellationToken);
                if (matchedInst != null)
                {
                    learner.InstitutionId = matchedInst.Id;
                    learner.CustomInstitution = null;
                    matchedInstitutionName = matchedInst.GetEntityName() ?? matchedInst.Name;
                }
                else
                {
                    learner.InstitutionId = null;
                    learner.Institution = null;
                    learner.CustomInstitution = instName;
                }
            }
        }

        // 4. Target Role & Target Roles
        if (request.TargetRoles != null)
        {
            var cleanRoles = request.TargetRoles
                .Where(r => !string.IsNullOrWhiteSpace(r))
                .Select(r => r.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            learner.TargetRoles = cleanRoles;

            var primaryRole = cleanRoles.FirstOrDefault();
            if (primaryRole != null)
            {
                matchedRoleTitle = await ApplyTargetRoleAsync(learner, primaryRole, cancellationToken);
            }
            else
            {
                learner.TargetRoleId = null;
                learner.TargetRole = null;
                learner.CustomRole = null;
            }
        }
        else if (request.TargetRole != null)
        {
            var roleTitle = request.TargetRole.Trim();
            if (string.IsNullOrEmpty(roleTitle))
            {
                learner.TargetRoleId = null;
                learner.TargetRole = null;
                learner.CustomRole = null;
                learner.TargetRoles = new List<string>();
            }
            else
            {
                matchedRoleTitle = await ApplyTargetRoleAsync(learner, roleTitle, cancellationToken);
                var existingRoles = (learner.TargetRoles ?? new List<string>())
                    .Where(r => !string.IsNullOrWhiteSpace(r))
                    .Select(r => r.Trim())
                    .ToList();

                // Promote the selected role to primary without discarding other saved goals,
                // enforcing the same limit as SaveLearnerOnboardingValidator.
                existingRoles.RemoveAll(r => r.Equals(roleTitle, StringComparison.OrdinalIgnoreCase));
                existingRoles.Insert(0, roleTitle);
                learner.TargetRoles = existingRoles.Take(10).ToList();
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Language))
        {
            learner.LearningLanguage = request.Language.Trim();
        }

        if (request.Skills != null)
        {
            var cleanSkills = request.Skills
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            learner.Skills = cleanSkills;
        }

        if (!string.IsNullOrWhiteSpace(request.AssessmentStatus))
        {
            learner.AssessmentStatus = request.AssessmentStatus.Trim();
        }

        if (request.IsComplete == true)
        {
            learner.OnboardingCompletedAt ??= DateTime.UtcNow;
        }

        if (isNewLearner)
        {
            await _learners.AddAsync(learner, cancellationToken);
        }
        else
        {
            learner.UpdatedAt = DateTime.UtcNow;
            learner.UpdatedBy = userId;
            await _learners.SaveChangesAsync(cancellationToken);
        }

        _logger.LogInformation("Saved onboarding profile for learner user {UserId}", userId);

        return new LearnerOnboardingResponse
        {
            Stage = learner.EducationStage,
            CustomStage = learner.CustomEducationStage,
            Course = matchedCourseName ?? (learner.CourseId == learner.Course?.Id ? learner.Course?.Name : null) ?? learner.CustomCourse,
            Institution = matchedInstitutionName ?? (learner.InstitutionId == learner.Institution?.Id ? (learner.Institution?.GetEntityName() ?? learner.Institution?.Name) : null) ?? learner.CustomInstitution,
            TargetRole = matchedRoleTitle ?? (learner.TargetRoleId == learner.TargetRole?.Id ? learner.TargetRole?.Title : null) ?? learner.CustomRole ?? learner.TargetRoles?.FirstOrDefault(),
            TargetRoles = learner.TargetRoles?.ToList() ?? new List<string>(),
            Language = learner.LearningLanguage,
            Skills = learner.Skills?.ToList() ?? new List<string>(),
            AssessmentStatus = learner.AssessmentStatus,
            CompletedAt = learner.OnboardingCompletedAt,
            IsComplete = learner.OnboardingCompletedAt.HasValue,
        };
    }

    private async Task<string?> ApplyTargetRoleAsync(Learner learner, string roleTitle, CancellationToken cancellationToken)
    {
        var matchedRole = await _techRoles.Get()
            .FirstOrDefaultAsync(r => r.Title.ToLower() == roleTitle.ToLower(), cancellationToken);
        if (matchedRole != null)
        {
            learner.TargetRoleId = matchedRole.Id;
            learner.CustomRole = null;
            return matchedRole.Title;
        }
        else
        {
            learner.TargetRoleId = null;
            learner.TargetRole = null;
            learner.CustomRole = roleTitle;
            return null;
        }
    }
}
