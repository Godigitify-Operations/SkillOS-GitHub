using System.Linq.Expressions;
using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyConnectedAccounts;

public sealed class UpdateMyConnectedAccountsValidator : LocalizedValidatorBase<UpdateMyConnectedAccountsCommand>
{
    public UpdateMyConnectedAccountsValidator()
    {
        AddUrlRules(x => x.GitHubUrl);
        AddUrlRules(x => x.LinkedInUrl);
        AddUrlRules(x => x.PortfolioUrl);
    }

    private void AddUrlRules(Expression<Func<UpdateMyConnectedAccountsCommand, string?>> expression)
    {
        RuleFor(expression)
            .Must(u => string.IsNullOrWhiteSpace(u) || u.Trim().Length <= 300)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .Must(u => string.IsNullOrWhiteSpace(u) ||
                       (Uri.TryCreate(u.Trim(), UriKind.Absolute, out var uri) &&
                        (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
