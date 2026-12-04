namespace SkillOS.Domain.Enum;

public enum BadgeType
{
    Badge = 1,
    Certificate = 2
}

public enum BadgeTriggerType
{
    Manual = 0,
    Automatic = 1,
    Scheduled = 2
}

public enum BadgeSourceType
{
    System = 0,
    Lab = 1,
    Assignment = 2,
    Course = 3,
    Contest = 4,
    Streak = 5
}
