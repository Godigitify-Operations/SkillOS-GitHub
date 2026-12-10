using FluentValidation;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohort;

public class UpdateCohortValidator : LocalizedValidatorBase<UpdateCohortCommand>
{
    public UpdateCohortValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.Name);
        MaximumLength(x => x.Name, 200);
        NotEmpty(x => x.Code);
        MaximumLength(x => x.Code, 50);
        MaximumLength(x => x.Description, 2000);
        NotEmpty(x => x.Timezone);
        MaximumLength(x => x.Timezone, 64);
        MaximumLength(x => x.Department, 100);
        MaximumLength(x => x.Section, 50);
        MaximumLength(x => x.Slug, 200);
        RuleFor(x => x.Slug)
            .Matches("^[a-z0-9]+(?:-[a-z0-9]+)*$")
            .When(x => !string.IsNullOrWhiteSpace(x.Slug))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
        MaximumLength(x => x.Currency, 10);
        MaximumLength(x => x.RefundPolicy, 2000);
        MaximumLength(x => x.LiveSessionLink, 500);
        RuleFor(x => x.LiveSessionLink)
            .Must(IsHttpOrHttpsUrl)
            .When(x => !string.IsNullOrWhiteSpace(x.LiveSessionLink))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
        MaximumLength(x => x.CommunityLink, 500);
        RuleFor(x => x.CommunityLink)
            .Must(IsHttpOrHttpsUrl)
            .When(x => !string.IsNullOrWhiteSpace(x.CommunityLink))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.DeliveryMode).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Visibility).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleFor(x => x.Status).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);

        NotEmpty(x => x.StartDate);
        NotEmpty(x => x.EndDate)
            .GreaterThan(x => x.StartDate)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.MinSeats)
            .LessThanOrEqualTo(x => x.MaxSeats!.Value)
            .When(x => x.MinSeats.HasValue && x.MaxSeats.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.CurrentSemester)
            .InclusiveBetween(1, CohortMapper.MaxSemester)
            .When(x => x.CurrentSemester.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Semesters)
            .InclusiveBetween(1, CohortMapper.MaxSemester)
            .When(x => x.Semesters != null)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    private static bool IsHttpOrHttpsUrl(string? value)
    {
        return Uri.TryCreate(value, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);
    }
}
