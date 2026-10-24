using SkillOS.Domain.Common;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class NotificationLogRepository : BaseRepository<NotificationLog>, INotificationLogRepository
{
    public NotificationLogRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
