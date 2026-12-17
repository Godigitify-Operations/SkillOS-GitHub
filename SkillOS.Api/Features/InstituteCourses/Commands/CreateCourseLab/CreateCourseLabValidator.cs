using FluentValidation;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;

public class CreateCourseLabValidator : LocalizedValidatorBase<CreateCourseLabCommand>
{
    public const int MaxStarterFiles = 20;
    public const int MaxAttachments = 20;
    public const int MaxTestCases = 50;

    public CreateCourseLabValidator(IStringLocalizer localizer)
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        RuleFor(x => x.ModuleId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);

        NotEmpty(x => x.LabCode);
        MaximumLength(x => x.LabCode, 50);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        MaximumLength(x => x.ShortDescription, 500);

        RuleFor(x => x.LabContent).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.Category).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
        RuleFor(x => x.SubmissionType).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.SubmissionType)
            .NotEqual(LabSubmissionType.Code)
            .When(x => x.Category == LabCategory.Project)
            .WithErrorCode(ErrorCodes.Course.ProjectLabCodeNotSupported)
            .WithMessage(_ => localizer[ErrorCodes.Course.ProjectLabCodeNotSupported]);

        RuleFor(x => x.AllowedLanguages)
            .NotEmpty()
            .When(x => x.Category == LabCategory.Practice)
            .WithErrorCode(ErrorCodes.Course.PracticeLabLanguageRequired)
            .WithMessage(_ => localizer[ErrorCodes.Course.PracticeLabLanguageRequired]);

        RuleForEach(x => x.AllowedLanguages)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .Must(lang => lang != null && CourseLabHelper.SupportedAllowedLanguages.Contains(lang.Trim()))
            .WithErrorCode(ErrorCodes.Course.UnsupportedLabLanguage)
            .WithMessage((_, lang) => localizer[
                ErrorCodes.Course.UnsupportedLabLanguage,
                lang ?? string.Empty,
                string.Join(", ", CourseLabHelper.SupportedAllowedLanguages)]);

        RuleFor(x => x.RuntimeLanguage)
            .IsInEnum()
            .When(x => x.RuntimeLanguage.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        MaximumLength(x => x.SetupSql, 65_536);

        RuleFor(x => x.Visibility).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.TotalPoints).GreaterThan(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.PassPoints)
            .GreaterThanOrEqualTo(0).WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .LessThanOrEqualTo(x => x.TotalPoints).WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.MaxAttempts).GreaterThan(0).When(x => x.MaxAttempts.HasValue).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.TimeLimitMinutes).GreaterThan(0).When(x => x.TimeLimitMinutes.HasValue).WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.AvailableUntil)
            .GreaterThan(x => x.AvailableFrom)
            .When(x => x.AvailableFrom.HasValue && x.AvailableUntil.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidDate);

        RuleFor(x => x.StarterFiles!.Count).LessThanOrEqualTo(MaxStarterFiles)
            .When(x => x.StarterFiles is not null).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.StarterFiles).ChildRules(file =>
        {
            file.RuleFor(f => f.FileName).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(255).WithErrorCode(ErrorCodes.Validation.MaxLength);
        });

        RuleFor(x => x.Attachments!.Count).LessThanOrEqualTo(MaxAttachments)
            .When(x => x.Attachments is not null).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.Attachments).ChildRules(attachment =>
        {
            attachment.RuleFor(a => a.Title).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(200).WithErrorCode(ErrorCodes.Validation.MaxLength);
            attachment.RuleFor(a => a.Type).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
            attachment.RuleFor(a => a.Url).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(1000).WithErrorCode(ErrorCodes.Validation.MaxLength);
        });

        RuleFor(x => x.TestCases)
            .NotEmpty()
            .When(x => x.Category == LabCategory.Practice)
            .WithErrorCode(ErrorCodes.Validation.Required)
            .WithMessage("Practice labs require at least one test case.");

        RuleFor(x => x.RunnerTemplateOverrides)
            .Must(CourseLabHelper.AreValidRunnerOverrides)
            .When(x => x.Category == LabCategory.Practice)
            .WithMessage("Each runner template must be 131,072 characters or fewer and include {{USER_CODE}}.");

        RuleFor(x => x.FunctionSignature)
            .Must(CourseLabHelper.IsValidFunctionSignature)
            .When(x => x.Category == LabCategory.Practice)
            .WithMessage("Function signature must specify a valid function name, return type, and up to 16 typed parameters.");

        RuleFor(x => x)
            .Must(x => CourseLabHelper.CanRunFunctionLab(x.FunctionSignature, x.AllowedLanguages, x.RunnerTemplateOverrides))
            .When(x => x.Category == LabCategory.Practice)
            .WithMessage("Function-based labs support Python, C++, Java, Go, JavaScript, and TypeScript only; runner overrides must match allowed languages.");

        RuleFor(x => x.TestCases!.Count).LessThanOrEqualTo(MaxTestCases)
            .When(x => x.TestCases is not null).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.TestCases).ChildRules(testCase =>
        {
            testCase.RuleFor(t => t.Title).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(200).WithErrorCode(ErrorCodes.Validation.MaxLength);
            testCase.RuleFor(t => t.PointsWeight).GreaterThanOrEqualTo(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
            testCase.RuleFor(t => t.ExpectedOutput).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        });
    }
}
