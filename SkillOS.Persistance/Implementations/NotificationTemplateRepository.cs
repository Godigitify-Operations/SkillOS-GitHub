using SkillOS.Domain.Common;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class NotificationTemplateRepository : BaseRepository<NotificationTemplate>, INotificationTemplateRepository
{
    public NotificationTemplateRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
