using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>The fields the create and edit forms share.</summary>
public interface IInstituteFields
{
    string Name { get; }
    string? ShortName { get; }
    string Code { get; }
    string Country { get; }
    string State { get; }
    string City { get; }
    string? Aliases { get; }
    string? LogoUrl { get; }
}

/// <summary>The rules for <see cref="IInstituteFields"/>, included by the create and edit validators.</summary>
public class InstituteFieldsValidator : LocalizedValidatorBase<IInstituteFields>
{
    public InstituteFieldsValidator()
    {
        NotEmpty(x => x.Name);
        MaximumLength(x => x.Name, InstituteHelper.NameMax);

        MaximumLength(x => x.ShortName, InstituteHelper.ShortNameMax);

        NotEmpty(x => x.Code);
        MaximumLength(x => x.Code, InstituteHelper.CodeMax);
        RuleFor(x => x.Code).Matches("^[A-Za-z0-9][A-Za-z0-9-]*$").WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        NotEmpty(x => x.Country);
        MaximumLength(x => x.Country, InstituteHelper.CountryMax);

        NotEmpty(x => x.State);
        MaximumLength(x => x.State, InstituteHelper.PlaceMax);

        NotEmpty(x => x.City);
        MaximumLength(x => x.City, InstituteHelper.PlaceMax);

        MaximumLength(x => x.Aliases, InstituteHelper.AliasesMax);

        MaximumLength(x => x.LogoUrl, InstituteHelper.LogoUrlMax);
        RuleFor(x => x.LogoUrl)
            .Must(url => string.IsNullOrWhiteSpace(url) || Uri.TryCreate(url, UriKind.Absolute, out var uri)
                && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
