using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Queries;

public class GetAllUsersValidator : SearchQueryValidatorBase<GetAllUsersQuery, UserResponse>
{
}
