using SkillOS.Domain.User;
using Mapster;

namespace SkillOS.Api.Features.Users.DTOs;

public class UserMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        // Roles are flattened from the UserRole join so the projection stays a single SQL query
        // (ProjectToType) — no Include needed at the call site.
        config.NewConfig<User, UserResponse>()
            .Map(dest => dest.FullName,
                 src => src.Learner != null && !string.IsNullOrEmpty(src.Learner.FullName)
                     ? src.Learner.FullName
                     : null)
            .Map(dest => dest.Roles,
                 src => src.UserRoles
                           .Where(ur => !ur.IsDeleted)
                           .Select(ur => new UserRoleResponse
                           {
                               RoleId = ur.RoleId,
                               Name   = ur.Role.Name
                           }));
    }
}
