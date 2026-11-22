namespace SkillOS.Domain.Enum;

/// <summary>
/// Where a menu is drawn in the sidebar. Portal: flat, by DisplayOrder. Console: grouped under
/// module headings. Pinned: the foot of the column.
/// </summary>
public enum NavSection
{
    Portal = 1,
    Console = 2,
    Pinned = 3,
}
