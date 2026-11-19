using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

/// <summary>
/// Shape rules shared by create and update. Lengths match the EF configurations, so oversize input
/// is a 400 here rather than a database exception.
/// </summary>
public abstract class CourseLabPayloadValidator<T> : LocalizedValidatorBase<T> where T : CourseLabPayload
{
    public const int MaxStarterFiles = 20;
    public const int MaxAttachments = 20;
    public const int MaxTestCases = 50;

    protected CourseLabPayloadValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);
        NotEmpty(x => x.LabCode);
        MaximumLength(x => x.LabCode, 50);
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);
        MaximumLength(x => x.ShortDescription, 500);

        RuleFor(x => x.LabContent).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.Category).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
        RuleFor(x => x.SubmissionType).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
        RuleFor(x => x.RuntimeLanguage).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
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
                .MaximumLength(300).WithErrorCode(ErrorCodes.Validation.MaxLength);
            attachment.RuleFor(a => a.Type).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
            attachment.RuleFor(a => a.Url).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(2000).WithErrorCode(ErrorCodes.Validation.MaxLength)
                .Must(BeHttpUrl).WithErrorCode(ErrorCodes.Validation.InvalidFormat);
            attachment.RuleFor(a => a.FileSizeBytes).GreaterThanOrEqualTo(0)
                .When(a => a.FileSizeBytes.HasValue).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        });

        RuleFor(x => x.TestCases!.Count).LessThanOrEqualTo(MaxTestCases)
            .When(x => x.TestCases is not null).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.TestCases).ChildRules(testCase =>
        {
            testCase.RuleFor(t => t.Title).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(200).WithErrorCode(ErrorCodes.Validation.MaxLength);
            testCase.RuleFor(t => t.ExpectedOutput).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
            testCase.RuleFor(t => t.PointsWeight).GreaterThan(0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
        });
    }

    /// <summary>
    /// Attachments are rendered as links for students, so only absolute http(s) URLs are stored —
    /// never <c>javascript:</c>, <c>data:</c>, or a browser-local <c>blob:</c> URL.
    /// </summary>
    private static bool BeHttpUrl(string? url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);
}
