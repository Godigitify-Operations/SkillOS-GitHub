using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Courses;

internal static class CourseMediaHelper
{
    public static string? ResolveBlobUrl(IBlobStorageService blobStorage, string container, string? blobKey)
    {
        if (string.IsNullOrWhiteSpace(blobKey))
            return null;

        if (blobKey.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            blobKey.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
            blobKey.StartsWith("/", StringComparison.Ordinal))
            return blobKey;

        return blobStorage.IsConfigured
            ? blobStorage.GetPublicUrl(container, blobKey).ToString()
            : null;
    }

    public static void ResolveCourseDetailsUrls(IBlobStorageService blobStorage, string container, CourseDetailsDto dto)
    {
        dto.ThumbnailUrl = ResolveBlobUrl(blobStorage, container, dto.ThumbnailUrl);
        dto.PreviewVideoUrl = ResolveBlobUrl(blobStorage, container, dto.PreviewVideoUrl);

        if (dto.Instructor is not null)
        {
            dto.Instructor.AvatarUrl = ResolveBlobUrl(blobStorage, container, dto.Instructor.AvatarUrl);
        }

        foreach (var item in dto.WhatYouWillLearn)
        {
            item.IconUrl = ResolveBlobUrl(blobStorage, container, item.IconUrl);
        }

        foreach (var item in dto.TargetAudience)
        {
            item.IconUrl = ResolveBlobUrl(blobStorage, container, item.IconUrl);
        }

        foreach (var module in dto.Modules)
        {
            foreach (var lesson in module.Lessons)
            {
                lesson.VideoUrl = lesson.IsFreePreview
                    ? ResolveBlobUrl(blobStorage, container, lesson.VideoUrl)
                    : null;
            }
        }

        foreach (var project in dto.Projects)
        {
            project.ThumbnailUrl = ResolveBlobUrl(blobStorage, container, project.ThumbnailUrl);
            project.IconUrl = ResolveBlobUrl(blobStorage, container, project.IconUrl);
        }

        foreach (var review in dto.Reviews)
        {
            review.AuthorAvatarUrl = ResolveBlobUrl(blobStorage, container, review.AuthorAvatarUrl);
        }
    }

    public static string FormatCategory(CourseCategory category) => category switch
    {
        CourseCategory.ArtificialIntelligence => "Artificial Intelligence",
        CourseCategory.DataScience => "Data Science",
        CourseCategory.FullStackDevelopment => "Full Stack Development",
        CourseCategory.CloudAndDevOps => "Cloud & DevOps",
        CourseCategory.CyberSecurity => "Cyber Security",
        CourseCategory.SystemDesign => "System Design",
        _ => "Other"
    };

    public static string FormatDifficulty(CourseDifficulty difficulty) => difficulty switch
    {
        CourseDifficulty.AllLevels => "All Levels",
        CourseDifficulty.Beginner => "Beginner",
        CourseDifficulty.Intermediate => "Intermediate",
        CourseDifficulty.Advanced => "Advanced",
        _ => "All Levels"
    };

    public static string FormatLanguage(CourseLanguage language) => language switch
    {
        CourseLanguage.English => "ENGLISH",
        CourseLanguage.Hinglish => "HINGLISH",
        CourseLanguage.Hindi => "HINDI",
        _ => "ENGLISH"
    };

    public static string FormatLessonType(LessonType type) => type switch
    {
        LessonType.Video => "Video",
        LessonType.CodingLab => "Coding Lab",
        LessonType.Article => "Article",
        LessonType.Quiz => "Quiz",
        _ => type.ToString()
    };
}

