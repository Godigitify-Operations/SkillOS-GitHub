namespace SkillOS.Domain.Enum;

public enum CohortType
{
    University = 1,
    Public = 2,
}

public enum CohortDeliveryMode
{
    Online = 1,
    Offline = 2,
    Hybrid = 3,
}

public enum CohortVisibility
{
    Private = 1,
    Unlisted = 2,
    Public = 3,
}

public enum CohortStatus
{
    Draft = 1,
    Open = 2,
    InProgress = 3,
    Completed = 4,
    Cancelled = 5,
}

public enum CohortMemberStatus
{
    Active = 1,
    Completed = 2,
    Withdrawn = 3,
    Transferred = 4,
}

public enum CohortEnrollmentSource
{
    Payment = 1,
    AdminAdded = 2,
    BulkImport = 3,
    Invite = 4,
}
