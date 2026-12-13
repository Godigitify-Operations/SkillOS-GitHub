using FluentValidation;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerStats;

public class GetAdminLearnerStatsValidator : LocalizedValidatorBase<GetAdminLearnerStatsQuery>
{
    public GetAdminLearnerStatsValidator()
    {
        MaximumLength(x => x.TimeZone, 64);

        RuleFor(x => x.TimeZone)
            .Must(id => ReportingTimeZone.TryResolve(id, out _))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
