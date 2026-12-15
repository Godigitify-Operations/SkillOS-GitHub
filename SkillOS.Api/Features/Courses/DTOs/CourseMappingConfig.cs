using Mapster;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Api.Features.Courses.Shared;

namespace SkillOS.Api.Features.Courses.DTOs;

public class CourseMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        config.NewConfig<CourseDetail, CourseSummaryDto>()
            .Map(dest => dest.Category, src =>
                src.Category == CourseCategory.ArtificialIntelligence ? "Artificial Intelligence" :
                src.Category == CourseCategory.DataScience ? "Data Science" :
                src.Category == CourseCategory.FullStackDevelopment ? "Full Stack Development" :
                src.Category == CourseCategory.CloudAndDevOps ? "Cloud & DevOps" :
                src.Category == CourseCategory.CyberSecurity ? "Cyber Security" :
                src.Category == CourseCategory.SystemDesign ? "System Design" :
                src.Category == CourseCategory.Dsa ? "DSA" :
                src.Category == CourseCategory.Databases ? "Databases" :
                src.Category == CourseCategory.WebAndApis ? "Web & APIs" :
                "")
            .Map(dest => dest.DifficultyLevel, src =>
                src.DifficultyLevel == CourseDifficulty.AllLevels ? "All Levels" :
                src.DifficultyLevel == CourseDifficulty.Beginner ? "Beginner" :
                src.DifficultyLevel == CourseDifficulty.Intermediate ? "Intermediate" :
                src.DifficultyLevel == CourseDifficulty.Advanced ? "Advanced" :
                "All Levels")
            .Map(dest => dest.TotalModules, src => src.Modules.Count(m => m.IsActive && !m.IsDeleted))
            .Map(dest => dest.TotalLessons, src => src.Modules.Where(m => m.IsActive && !m.IsDeleted).SelectMany(m => m.Lectures).Count(l => l.IsActive && !l.IsDeleted))
            .Map(dest => dest.ThumbnailUrl, src => src.ThumbnailBlob)
            .Map(dest => dest.Language, src =>
                src.Language == CourseLanguage.English ? "ENGLISH" :
                src.Language == CourseLanguage.Hinglish ? "HINGLISH" :
                src.Language == CourseLanguage.Hindi ? "HINDI" :
                "ENGLISH")
            .Map(dest => dest.InstructorName, src => src.Instructor != null ? src.Instructor.Name : null);

        config.NewConfig<ProgrammeCourse, UniversityCourseSummaryDto>()
            .Map(dest => dest.Semester, src => src.Semester)
            .Map(dest => dest.CourseCode, src => src.CourseCode)
            .Map(dest => dest.CourseClassification, src => src.CourseClassification)
            .Map(dest => dest.Credits, src => src.Credits)
            .Map(dest => dest.DisplayOrder, src => src.DisplayOrder)
            .Map(dest => dest.Id, src => src.Course!.Id)
            .Map(dest => dest.Title, src => src.Course!.Title)
            .Map(dest => dest.Slug, src => src.Course!.Slug)
            .Map(dest => dest.Subtitle, src => src.Course!.Subtitle)
            .Map(dest => dest.BadgeText, src => src.Course!.BadgeText)
            .Map(dest => dest.DurationWeeks, src => src.Course!.DurationWeeks)
            .Map(dest => dest.TotalHours, src => src.Course!.TotalHours)
            .Map(dest => dest.TotalModules, src => src.Course!.Modules.Count(m => m.IsActive && !m.IsDeleted))
            .Map(dest => dest.TotalLessons, src => src.Course!.Modules.Where(m => m.IsActive && !m.IsDeleted).SelectMany(m => m.Lectures).Count(l => l.IsActive && !l.IsDeleted))
            .Map(dest => dest.BasePrice, src => src.Course!.BasePrice)
            .Map(dest => dest.DiscountedPrice, src => src.Course!.DiscountedPrice)
            .Map(dest => dest.ThumbnailUrl, src => src.Course!.ThumbnailBlob)
            .Map(dest => dest.AverageRating, src => src.Course!.AverageRating)
            .Map(dest => dest.TotalRatings, src => src.Course!.TotalRatings)
            .Map(dest => dest.TotalLearners, src => src.Course!.TotalLearners)
            .Map(dest => dest.InstructorName, src => src.Course!.Instructor != null ? src.Course!.Instructor.Name : null)
            .Map(dest => dest.Category, src =>
                src.Course!.Category == CourseCategory.ArtificialIntelligence ? "Artificial Intelligence" :
                src.Course!.Category == CourseCategory.DataScience ? "Data Science" :
                src.Course!.Category == CourseCategory.FullStackDevelopment ? "Full Stack Development" :
                src.Course!.Category == CourseCategory.CloudAndDevOps ? "Cloud & DevOps" :
                src.Course!.Category == CourseCategory.CyberSecurity ? "Cyber Security" :
                src.Course!.Category == CourseCategory.SystemDesign ? "System Design" :
                src.Course!.Category == CourseCategory.Dsa ? "DSA" :
                src.Course!.Category == CourseCategory.Databases ? "Databases" :
                src.Course!.Category == CourseCategory.WebAndApis ? "Web & APIs" :
                "")
            .Map(dest => dest.DifficultyLevel, src =>
                src.Course!.DifficultyLevel == CourseDifficulty.AllLevels ? "All Levels" :
                src.Course!.DifficultyLevel == CourseDifficulty.Beginner ? "Beginner" :
                src.Course!.DifficultyLevel == CourseDifficulty.Intermediate ? "Intermediate" :
                src.Course!.DifficultyLevel == CourseDifficulty.Advanced ? "Advanced" :
                "All Levels")
            .Map(dest => dest.Language, src =>
                src.Course!.Language == CourseLanguage.English ? "ENGLISH" :
                src.Course!.Language == CourseLanguage.Hinglish ? "HINGLISH" :
                src.Course!.Language == CourseLanguage.Hindi ? "HINDI" :
                "ENGLISH");

        config.NewConfig<Instructor, InstructorDto>()
            .Map(dest => dest.AvatarUrl, src => src.AvatarBlob);

        config.NewConfig<CourseHighlight, CourseHighlightDto>()
            .Map(dest => dest.IconUrl, src => src.IconBlob);

        config.NewConfig<CourseCareerOutcome, CareerOutcomeDto>();

        config.NewConfig<CourseCurriculumLecture, LessonDto>()
            .Map(dest => dest.LessonNumber, src => src.LectureNumber)
            .Map(dest => dest.LessonType, src => "Video")
            // Never expose paid lesson videos on the anonymous endpoint.
            .Map(dest => dest.VideoUrl, src => src.IsFreePreview ? src.VideoBlob : null);

        config.NewConfig<CourseCurriculumModule, ModuleDto>()
            .Map(dest => dest.Lessons, src => src.Lectures
                .Where(l => l.IsActive)
                .OrderBy(l => l.OrderIndex));

        config.NewConfig<CourseProject, ProjectDto>()
            .Map(dest => dest.ThumbnailUrl, src => src.ThumbnailUrl)
            .Map(dest => dest.IconUrl, src => src.IconUrl)
            .Map(dest => dest.ToolsUsed, src => src.ToolsUsed ?? new List<string>());

        config.NewConfig<CourseReview, ReviewDto>()
            .Map(dest => dest.AuthorAvatarUrl, src => src.AuthorAvatarBlob);

        config.NewConfig<CourseDetail, CourseDetailsDto>()
            .Map(dest => dest.Category, src => CourseMediaHelper.FormatCategory(src.Category))
            .Map(dest => dest.CategoryCode, src => src.Category.HasValue ? (int)src.Category.Value : 0)
            .Map(dest => dest.DifficultyLevel, src => CourseMediaHelper.FormatDifficulty(src.DifficultyLevel))
            .Map(dest => dest.DiscountPercentage, src =>
                src.BasePrice > 0 && src.DiscountedPrice < src.BasePrice
                    ? (int)Math.Round((src.BasePrice - src.DiscountedPrice) / src.BasePrice * 100m, MidpointRounding.AwayFromZero)
                    : 0)
            .Map(dest => dest.ThumbnailUrl, src => src.ThumbnailBlob)
            .Map(dest => dest.PreviewVideoUrl, src => src.PreviewVideoBlob)
            .Map(dest => dest.RelatedTopics, src => src.RelatedTopics ?? new List<string>())
            .Map(dest => dest.WhatYouWillLearn, src => src.Highlights
                .Where(h => h.IsActive && h.Type == HighlightType.WhatYouWillLearn)
                .OrderBy(h => h.OrderIndex))
            .Map(dest => dest.TargetAudience, src => src.Highlights
                .Where(h => h.IsActive && h.Type == HighlightType.TargetAudience)
                .OrderBy(h => h.OrderIndex))
            .Map(dest => dest.CareerOutcomes, src => src.CareerOutcomes
                .Where(o => o.IsActive)
                .OrderBy(o => o.OrderIndex))
            .Map(dest => dest.Modules, src => src.Modules
                .Where(m => m.IsActive)
                .OrderBy(m => m.OrderIndex))
            .Map(dest => dest.TotalModules, src => src.Modules.Count(m => m.IsActive))
            .Map(dest => dest.TotalLessons, src => src.Modules
                .Where(m => m.IsActive)
                .SelectMany(m => m.Lectures)
                .Count(l => l.IsActive))
            .Map(dest => dest.Projects, src => src.Projects
                .Where(p => p.IsActive)
                .OrderBy(p => p.OrderIndex))
            .Map(dest => dest.Reviews, src => src.Reviews
                .Where(r => r.IsActive)
                .OrderByDescending(r => r.CreatedAt));
    }
}

