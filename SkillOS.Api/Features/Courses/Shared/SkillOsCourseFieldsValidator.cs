using FluentValidation;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Courses.Shared;

public interface ISkillOsCourseCommand
{
    string Title { get; }
    string? CourseCode { get; }
    string Subtitle { get; }
    CourseCategory Category { get; }
    CourseDifficulty DifficultyLevel { get; }
    CourseLanguage Language { get; }
    string? BadgeText { get; }
    int DurationWeeks { get; }
    int TotalHours { get; }
    decimal BasePrice { get; }
    decimal DiscountedPrice { get; }
    string? ThumbnailBlob { get; }
    string? PreviewVideoBlob { get; }
    string? PreviewVideoDuration { get; }
    List<string> RelatedTopics { get; }
    CourseInstructorInputDto? NewInstructor { get; }
    List<CourseHighlightInputDto> WhatYouWillLearn { get; }
    List<CourseHighlightInputDto> TargetAudience { get; }
    List<CourseCareerOutcomeInputDto> CareerOutcomes { get; }
    List<CourseProjectInputDto> Projects { get; }
}

public class SkillOsCourseFieldsValidator : LocalizedValidatorBase<ISkillOsCourseCommand>
{
    public SkillOsCourseFieldsValidator()
    {
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        MaximumLength(x => x.CourseCode, 50);

        NotEmpty(x => x.Subtitle);
        MaximumLength(x => x.Subtitle, 1000);

        MaximumLength(x => x.BadgeText, 100);
        MaximumLength(x => x.ThumbnailBlob, 500);
        MaximumLength(x => x.PreviewVideoBlob, 500);
        MaximumLength(x => x.PreviewVideoDuration, 50);

        RuleFor(x => x.Category)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.DifficultyLevel)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.Language)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.DurationWeeks)
            .InclusiveBetween(1, 104)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.TotalHours)
            .InclusiveBetween(1, 1000)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.BasePrice)
            .GreaterThanOrEqualTo(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.DiscountedPrice)
            .GreaterThanOrEqualTo(0)
            .LessThanOrEqualTo(x => x.BasePrice)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.RelatedTopics)
            .Must(topics => topics.Count <= 30)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.RelatedTopics)
            .NotEmpty()
            .MaximumLength(100);

        RuleForEach(x => x.WhatYouWillLearn).ChildRules(h =>
        {
            h.RuleFor(i => i.Title).NotEmpty().MaximumLength(200);
            h.RuleFor(i => i.Description).NotEmpty().MaximumLength(1000);
        });

        RuleForEach(x => x.TargetAudience).ChildRules(h =>
        {
            h.RuleFor(i => i.Title).NotEmpty().MaximumLength(200);
            h.RuleFor(i => i.Description).NotEmpty().MaximumLength(1000);
        });

        RuleForEach(x => x.CareerOutcomes).ChildRules(o =>
        {
            o.RuleFor(i => i.RoleTitle).NotEmpty().MaximumLength(200);
            o.RuleFor(i => i.Description).MaximumLength(500);
            o.RuleFor(i => i.AverageSalary).MaximumLength(100);
        });

        RuleForEach(x => x.Projects).ChildRules(p =>
        {
            p.RuleFor(i => i.Title).NotEmpty().MaximumLength(200);
            p.RuleFor(i => i.Description).NotEmpty().MaximumLength(1000);
            p.RuleFor(i => i.ThumbnailUrl).MaximumLength(500);
            p.RuleFor(i => i.ToolsUsed)
                .Must(tools => tools.Count <= 20)
                .WithErrorCode(ErrorCodes.Validation.InvalidRange);
            p.RuleForEach(i => i.ToolsUsed)
                .NotEmpty()
                .MaximumLength(100);
        });

        When(x => x.NewInstructor is not null, () =>
        {
            RuleFor(x => x.NewInstructor!.Name).NotEmpty().MaximumLength(200);
            RuleFor(x => x.NewInstructor!.Title).NotEmpty().MaximumLength(200);
            RuleFor(x => x.NewInstructor!.Bio).NotEmpty().MaximumLength(2000);
            RuleFor(x => x.NewInstructor!.AvatarBlob).MaximumLength(500);
            RuleFor(x => x.NewInstructor!.ExperienceYears).MaximumLength(50);
            RuleFor(x => x.NewInstructor!.TotalCourses).MaximumLength(50);
            RuleFor(x => x.NewInstructor!.TotalLearners).MaximumLength(50);
            When(x => !string.IsNullOrWhiteSpace(x.NewInstructor!.Email), () =>
            {
                RuleFor(x => x.NewInstructor!.Email!).EmailAddress().MaximumLength(255);
            });
        });
    }
}
