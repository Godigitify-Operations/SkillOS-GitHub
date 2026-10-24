using SkillOS.Domain.Common;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class UserNotificationPreferenceRepository : BaseRepository<UserNotificationPreference>, IUserNotificationPreferenceRepository
{
    public UserNotificationPreferenceRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
