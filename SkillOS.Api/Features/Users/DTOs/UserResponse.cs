using System;
using System.Text.Json.Serialization;

namespace SkillOS.Api.Features.Users.DTOs;

public class UserResponse
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? Location { get; set; }
    public string? State { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public string? LanguageCode { get; set; }
    public string? ProfileImageUrl { get; set; }
    [JsonIgnore]
    public string? ProfileImageBlobKey { get; set; }
    public string? SignUpProvider { get; set; }
    public string? GitHubUrl { get; set; }
    public string? LinkedInUrl { get; set; }
    public string? PortfolioUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public InstituteProfileDto? Institute { get; set; }
    public List<UserRoleResponse> Roles { get; set; } = new();
}

public class InstituteProfileDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? ShortName { get; set; }
    public string? Code { get; set; }
    public string ShortDescription { get; set; } = string.Empty;
    public string? WebsiteUrl { get; set; }
    public string? LogoUrl { get; set; }
    public string City { get; set; } = string.Empty;
    public string? Region { get; set; }
    public string Country { get; set; } = "India";
    public string? Address { get; set; }
    public int? FoundedYear { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
}

public class UserRoleResponse
{
    public Guid RoleId { get; set; }
    public string Name { get; set; } = string.Empty;
}
