using FluentValidation;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseResource;

public class UpdateCourseResourceValidator : LocalizedValidatorBase<UpdateCourseResourceCommand>
{
    public UpdateCourseResourceValidator()
    {
        RuleFor(x => x.ResourceId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);

        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        RuleFor(x => x.ModuleId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
        RuleFor(x => x.LectureId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        RuleFor(x => x.ResourceType).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        NotEmpty(x => x.ResourceUrl);
        MaximumLength(x => x.ResourceUrl, 2000);

        RuleFor(x => x.ResourceUrl)
            .Must(url => !url.TrimStart().StartsWith("javascript:", StringComparison.OrdinalIgnoreCase) &&
                         !url.TrimStart().StartsWith("vbscript:", StringComparison.OrdinalIgnoreCase) &&
                         !url.TrimStart().StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.ResourceUrl)
            .Must(url => Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
                         (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            .When(x => x.ResourceType == AttachmentType.ExternalUrl)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x)
            .Must(x => CourseMediaHelper.IsValidResourceUrlForType(x.ResourceUrl, x.ResourceType))
            .When(x => x.ResourceType != AttachmentType.ExternalUrl && !string.IsNullOrWhiteSpace(x.ResourceUrl))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.FileSizeBytes)
            .GreaterThanOrEqualTo(0)
            .When(x => x.FileSizeBytes.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.OrderIndex)
            .GreaterThanOrEqualTo(0)
            .When(x => x.OrderIndex.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
