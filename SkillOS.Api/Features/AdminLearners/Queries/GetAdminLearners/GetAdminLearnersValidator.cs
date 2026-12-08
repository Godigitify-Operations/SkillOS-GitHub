using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearners;

public class GetAdminLearnersValidator : LocalizedValidatorBase<GetAdminLearnersQuery>
{
    public GetAdminLearnersValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        MaximumLength(x => x.Search, 200);
        MaximumLength(x => x.BatchName, 200);
        MaximumLength(x => x.Status, 50);
    }
}
