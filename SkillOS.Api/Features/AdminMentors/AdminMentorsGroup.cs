using FastEndpoints;

namespace SkillOS.Api.Features.AdminMentors;

public sealed class AdminMentorsGroup : Group
{
    public AdminMentorsGroup()
    {
        Configure("api/admin/mentors", ep => ep.Description(x => x.WithTags("Admin Mentors")));
    }
}
