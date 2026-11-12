using Mapster;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.DTOs;

public class CourseMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        // SQL-translatable projection for paged list queries (no Include chains needed).
        config.NewConfig<Course, CourseSummaryDto>()
            .Map(dest => dest.Category, src =>
                src.Category == CourseCategory.ArtificialIntelligence ? "Artificial Intelligence" :
                src.Category == CourseCategory.DataScience ? "Data Science" :
                src.Category == CourseCategory.FullStackDevelopment ? "Full Stack Development" :
                src.Category == CourseCategory.CloudAndDevOps ? "Cloud & DevOps" :
                src.Category == CourseCategory.CyberSecurity ? "Cyber Security" :
                src.Category == CourseCategory.SystemDesign ? "System Design" :
                "Other")
            .Map(dest => dest.DifficultyLevel, src =>
                src.DifficultyLevel == CourseDifficulty.AllLevels ? "All Levels" :
                src.DifficultyLevel == CourseDifficulty.Beginner ? "Beginner" :
                src.DifficultyLevel == CourseDifficulty.Intermediate ? "Intermediate" :
                src.DifficultyLevel == CourseDifficulty.Advanced ? "Advanced" :
                "All Levels")
            .Map(dest => dest.TotalModules, src => src.Modules.Count(m => m.IsActive))
            .Map(dest => dest.TotalLessons, src => src.Modules.Where(m => m.IsActive).SelectMany(m => m.Lessons).Count(l => l.IsActive))
            .Map(dest => dest.ThumbnailUrl, src => src.ThumbnailBlob)
            .Map(dest => dest.Language, src =>
                src.Language == CourseLanguage.English ? "ENGLISH" :
                src.Language == CourseLanguage.Hinglish ? "HINGLISH" :
                src.Language == CourseLanguage.Hindi ? "HINDI" :
                "ENGLISH")
            .Map(dest => dest.InstructorName, src => src.Instructor != null ? src.Instructor.Name : null);

        config.NewConfig<Instructor, InstructorDto>()
            .Map(dest => dest.AvatarUrl, src => src.AvatarBlob);

        config.NewConfig<CourseHighlight, CourseHighlightDto>()
            .Map(dest => dest.IconUrl, src => src.IconBlob);

        config.NewConfig<CourseCareerOutcome, CareerOutcomeDto>();

        config.NewConfig<CourseCurriculumLesson, LessonDto>()
            .Map(dest => dest.LessonType, src => CourseMediaHelper.FormatLessonType(src.LessonType))
            // Never expose paid lesson video blobs on the anonymous details endpoint.
            .Map(dest => dest.VideoUrl, src => src.IsFreePreview ? src.VideoBlob : null);

        config.NewConfig<CourseCurriculumModule, ModuleDto>()
            .Map(dest => dest.Lessons, src => src.Lessons
                .Where(l => l.IsActive)
                .OrderBy(l => l.OrderIndex));

        config.NewConfig<CourseProject, ProjectDto>()
            .Map(dest => dest.ThumbnailUrl, src => src.ThumbnailBlob)
            .Map(dest => dest.IconUrl, src => src.IconBlob)
            .Map(dest => dest.ToolsUsed, src => src.ToolsUsed ?? new List<string>());

        config.NewConfig<CourseReview, ReviewDto>()
            .Map(dest => dest.AuthorAvatarUrl, src => src.AuthorAvatarBlob);

        config.NewConfig<Course, CourseDetailsDto>()
            .Map(dest => dest.Category, src => CourseMediaHelper.FormatCategory(src.Category))
            .Map(dest => dest.CategoryCode, src => (int)src.Category)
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
                .SelectMany(m => m.Lessons)
                .Count(l => l.IsActive))
            .Map(dest => dest.Projects, src => src.Projects
                .Where(p => p.IsActive)
                .OrderBy(p => p.OrderIndex))
            .Map(dest => dest.Reviews, src => src.Reviews
                .Where(r => r.IsActive)
                .OrderByDescending(r => r.CreatedAt));
    }
}

