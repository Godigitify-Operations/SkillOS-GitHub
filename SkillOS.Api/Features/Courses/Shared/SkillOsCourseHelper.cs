using System.Text.RegularExpressions;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Courses.Shared;

internal static partial class SkillOsCourseHelper
{
    public static Task<bool> IsSuperAdminAsync(
        IUserRoleRepository userRoles,
        UserContext userContext,
        CancellationToken cancellationToken)
    {
        return userRoles.ExistsAsync(
            ur => ur.UserId == userContext.UserId
                  && ur.RoleId == SystemRoles.Administrator
                  && !ur.IsDeleted
                  && ur.IsActive,
            cancellationToken);
    }

    public static Task<bool> IsSkillOSMentorAsync(
        IUserRoleRepository userRoles,
        UserContext userContext,
        CancellationToken cancellationToken)
    {
        return userRoles.ExistsAsync(
            ur => ur.UserId == userContext.UserId
                  && ur.RoleId == SystemRoles.SkillOSMentor
                  && !ur.IsDeleted
                  && ur.IsActive,
            cancellationToken);
    }

    public static Task<bool> IsSuperAdminOrSkillOSMentorAsync(
        IUserRoleRepository userRoles,
        UserContext userContext,
        CancellationToken cancellationToken)
    {
        return userRoles.ExistsAsync(
            ur => ur.UserId == userContext.UserId
                  && (ur.RoleId == SystemRoles.Administrator || ur.RoleId == SystemRoles.SkillOSMentor)
                  && !ur.IsDeleted
                  && ur.IsActive,
            cancellationToken);
    }

    public static Instructor BuildInstructor(CourseInstructorInputDto input, DateTime now)
    {
        return new Instructor
        {
            Name = input.Name.Trim(),
            Title = input.Title.Trim(),
            Bio = input.Bio.Trim(),
            AvatarBlob = input.AvatarBlob?.Trim() ?? string.Empty,
            IsVerified = input.IsVerified,
            ExperienceYears = input.ExperienceYears.Trim(),
            TotalCourses = input.TotalCourses.Trim(),
            TotalLearners = input.TotalLearners.Trim(),
            IsActive = true,
            CreatedAt = now,
        };
    }

    public static List<string> NormalizeTopics(IEnumerable<string> topics)
    {
        return topics
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    public static void PopulateCourseCollections(
        CourseDetail course,
        IReadOnlyList<CourseHighlightInputDto> whatYouWillLearn,
        IReadOnlyList<CourseHighlightInputDto> targetAudience,
        IReadOnlyList<CourseCareerOutcomeInputDto> careerOutcomes,
        IReadOnlyList<CourseProjectInputDto> projects,
        DateTime now)
    {
        AddHighlights(course, HighlightType.WhatYouWillLearn, whatYouWillLearn, now);
        AddHighlights(course, HighlightType.TargetAudience, targetAudience, now);

        for (var i = 0; i < careerOutcomes.Count; i++)
        {
            var item = careerOutcomes[i];
            course.CareerOutcomes.Add(new CourseCareerOutcome
            {
                CourseId = course.Id,
                RoleTitle = item.RoleTitle.Trim(),
                Description = string.IsNullOrWhiteSpace(item.Description) ? null : item.Description.Trim(),
                AverageSalary = string.IsNullOrWhiteSpace(item.AverageSalary) ? null : item.AverageSalary.Trim(),
                OrderIndex = i + 1,
                IsActive = true,
                CreatedAt = now,
            });
        }

        for (var i = 0; i < projects.Count; i++)
        {
            var item = projects[i];
            course.Projects.Add(new CourseProject
            {
                CourseId = course.Id,
                Title = item.Title.Trim(),
                Description = item.Description.Trim(),
                ThumbnailUrl = item.ThumbnailUrl?.Trim() ?? string.Empty,
                ToolsUsed = item.ToolsUsed
                    .Where(t => !string.IsNullOrWhiteSpace(t))
                    .Select(t => t.Trim())
                    .ToList(),
                OrderIndex = i + 1,
                IsActive = true,
                CreatedAt = now,
            });
        }
    }

    public static string? NormalizeCourseCode(string? code) =>
        string.IsNullOrWhiteSpace(code) ? null : code.Trim().ToUpperInvariant();

    public static string GenerateSlug(string input)
    {
        var slug = input.ToLowerInvariant()
            .Replace("&", "and")
            .Replace(" ", "-")
            .Replace("_", "-");
        slug = NonSlugCharsRegex().Replace(slug, "");
        slug = MultiHyphenRegex().Replace(slug, "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
    }

    private static void AddHighlights(
        CourseDetail course,
        HighlightType type,
        IReadOnlyList<CourseHighlightInputDto> items,
        DateTime now)
    {
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            course.Highlights.Add(new CourseHighlight
            {
                CourseId = course.Id,
                Type = type,
                Title = item.Title.Trim(),
                Description = item.Description.Trim(),
                IconBlob = string.IsNullOrWhiteSpace(item.IconBlob) ? null : item.IconBlob.Trim(),
                OrderIndex = i + 1,
                IsActive = true,
                CreatedAt = now,
            });
        }
    }

    [GeneratedRegex("[^a-z0-9\\-]")]
    private static partial Regex NonSlugCharsRegex();

    [GeneratedRegex("-+")]
    private static partial Regex MultiHyphenRegex();
}
