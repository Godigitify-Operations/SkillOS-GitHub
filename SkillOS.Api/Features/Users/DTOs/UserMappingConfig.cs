using SkillOS.Domain.User;
using Mapster;

namespace SkillOS.Api.Features.Users.DTOs;

public class UserMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        // Roles flattened from UserRole so ProjectToType stays one SQL query.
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
