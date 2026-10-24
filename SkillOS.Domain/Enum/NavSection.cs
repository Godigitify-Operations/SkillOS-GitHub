namespace SkillOS.Domain.Enum;

/// <summary>
/// Where a menu is drawn in the client's sidebar.
///
/// Grouping by module alone would give a learner seven headings over one or two rows each, where the
/// design has a single unheaded list. So the section decides the shape and the module decides the
/// grouping *within* the console:
///   Portal  — flat, ordered by DisplayOrder, no headings.
///   Console — grouped by module, heading is the module name.
///   Pinned  — the foot of the column, above the profile card.
/// </summary>
public enum NavSection
{
    Portal = 1,
    Console = 2,
    Pinned = 3,
}
