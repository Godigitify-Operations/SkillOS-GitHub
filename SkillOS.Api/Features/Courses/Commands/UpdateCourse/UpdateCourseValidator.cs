using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Courses.Commands.UpdateCourse;

public class UpdateCourseValidator : LocalizedValidatorBase<UpdateCourseCommand>
{
    public UpdateCourseValidator()
    {
        NotEmpty(x => x.CourseSlug);
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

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
        });

        When(x => x.NewInstructor is not null, () =>
        {
            RuleFor(x => x.NewInstructor!.Name).NotEmpty().MaximumLength(200);
            RuleFor(x => x.NewInstructor!.Title).NotEmpty().MaximumLength(200);
            RuleFor(x => x.NewInstructor!.Bio).NotEmpty().MaximumLength(2000);
        });
    }
}
