using FluentValidation;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutes;

public class GetAdminInstitutesValidator : LocalizedValidatorBase<GetAdminInstitutesQuery>
{
    public GetAdminInstitutesValidator()
    {
        MaximumLength(x => x.Search, 200);
        MaximumLength(x => x.State, 150);

        RuleFor(x => x.AdminStatus)
            .Must(s => string.IsNullOrWhiteSpace(s) || AdminStatusFilter.All.Contains(s.Trim().ToLowerInvariant()))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Page).GreaterThanOrEqualTo(1).WithErrorCode(ErrorCodes.Validation.InvalidFormat);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100).WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
