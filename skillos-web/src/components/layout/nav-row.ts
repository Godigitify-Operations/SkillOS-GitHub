/**
 * The one row style every navigation surface in the portal shares.
 *
 * The sidebar's nav rows and the account menu's items are the same control drawn in two places —
 * same height, same 20px icon, same gap, same idle-to-hover transition. So they are the same
 * constants rather than two sets of classes that start identical and drift the first time one of
 * them is nudged. A dropdown built on its primitive's defaults is the drift: 16px icons, tighter
 * padding, a different hover colour and a different corner radius, all of which read as a menu
 * borrowed from another app.
 *
 * `focus:` alongside `hover:` is there for the menu specifically. A dropdown item is highlighted by
 * the arrow keys as well as by the pointer, and Base UI drives that through `:focus` — without it
 * the keyboard path is invisible.
 */
export const NAV_ROW =
  "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors";

export const NAV_ROW_IDLE =
  "text-muted-foreground hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground";

/**
 * The active row is a **tint with indigo text**, not a solid blue bar.
 *
 * That is the redesign's call and it earns its place: the sidebar sits beside a page whose only
 * saturated blues are the things you press — Submit, Start practising. A solid blue row would be
 * the loudest element on the screen and would read as the primary action rather than as "you are
 * here". `--brand-indigo` is the interface colour for exactly this; see globals.css.
 */
export const NAV_ROW_ACTIVE = "bg-brand-tint text-brand-indigo hover:bg-brand-tint";

/**
 * Set on every nav icon explicitly. The sidebar would be fine without it, but the dropdown
 * primitive sizes unclassed icons to 16px, and an account menu whose icons are a size down from the
 * sidebar's is the first thing that looks wrong.
 */
export const NAV_ICON = "size-5 shrink-0";
