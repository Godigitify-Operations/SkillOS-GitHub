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
                     : (!string.IsNullOrEmpty(src.UserName) && !src.UserName.Contains('@') ? src.UserName : null))
            .Map(dest => dest.FirstName,
                 src => src.Learner != null ? src.Learner.FirstName : null)
            .Map(dest => dest.LastName,
                 src => src.Learner != null ? src.Learner.LastName : null)
            .Map(dest => dest.Location,
                 src => src.Learner != null
                     ? src.Learner.Location
                     : (src.University != null ? src.University.City : null))
            .Map(dest => dest.State,
                 src => src.Learner != null
                     ? src.Learner.State
                     : (src.University != null ? src.University.Region : null))
            .Map(dest => dest.Institute,
                 src => src.University != null
                     ? new InstituteProfileDto
                     {
                         Id = src.University.Id,
                         Name = src.University.Name,
                         ShortName = src.University.ShortName,
                         Code = src.University.Code,
                         ShortDescription = src.University.ShortDescription,
                         WebsiteUrl = src.University.WebsiteUrl,
                         LogoUrl = src.University.LogoUrl,
                         City = src.University.City,
                         Region = src.University.Region,
                         Country = src.University.Country,
                         Address = src.University.Address,
                         FoundedYear = src.University.FoundedYear,
                         ContactEmail = src.University.ContactEmail,
                         ContactPhone = src.University.ContactPhone,
                     }
                     : null)
            .Map(dest => dest.ProfileImageBlobKey,
                 src => src.ProfileImageBlobKey)
            .Ignore(dest => dest.ProfileImageUrl!)
            .Map(dest => dest.SignUpProvider,
                 src => src.SignUpProvider ?? "password")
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
