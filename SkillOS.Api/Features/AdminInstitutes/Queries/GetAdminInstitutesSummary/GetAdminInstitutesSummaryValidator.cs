using FluentValidation;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesSummary;

public class GetAdminInstitutesSummaryValidator : LocalizedValidatorBase<GetAdminInstitutesSummaryQuery>
{
    public GetAdminInstitutesSummaryValidator()
    {
        MaximumLength(x => x.TimeZone, 64);

        RuleFor(x => x.TimeZone)
            .Must(id => ReportingTimeZone.TryResolve(id, out _))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
