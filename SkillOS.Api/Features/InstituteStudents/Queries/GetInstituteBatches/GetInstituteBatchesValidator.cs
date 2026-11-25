using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteBatches;

public class GetInstituteBatchesValidator : LocalizedValidatorBase<GetInstituteBatchesQuery>
{
    public GetInstituteBatchesValidator()
    {
    }
}
