/**
 * The one popup style every "type and pick from a list" control in the app shares.
 *
 * Two of them already exist and they sit on the same screen: the interested-areas combobox and the
 * location autocomplete, one above the other on the same form. Left on their primitives' defaults
 * they are not the same control — 8px corners under a 12px field, 4px rows against the app's 10px, a
 * neutral grey highlight where every other chosen thing in the app is brand-tinted, and a regular
 * weight where the nav rows and chips are medium. Each difference is small and the sum reads as a
 * menu borrowed from another app, which is exactly what `nav-row.ts` exists to stop happening to the
 * sidebar and the account menu. Same fix, same shape: one set of constants, two consumers.
 *
 * ## What is here and what is not
 *
 * Only the visual concerns — radius, border, fill, shadow, row geometry, colour. Sizing (the anchor
 * width, the available-height cap) and the open/close animation stay at the call sites, because those
 * come from the primitive's own CSS variables and each primitive publishes its own. A constant that
 * tried to own them would either duplicate what `ComboboxContent` already sets or fight it.
 *
 * ## The colours
 *
 * `bg-brand-tint` / `text-primary` for a highlighted row, which is the pairing the sidebar count pill
 * already uses and the same pairing the interest chips are drawn in — so the row you are about to
 * pick and the chip it becomes are the same colour. `bg-accent` (the primitives' default) is a
 * neutral grey that appears nowhere else in this app.
 */

/** The popup box. Merge over the primitive's own sizing/animation classes rather than replacing them. */
export const LISTBOX_POPUP =
  "rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_12px_32px_-12px_rgba(16,24,40,0.28)] ring-0";

/**
 * The scrolling list inside it.
 *
 * 18rem is about six rows at the geometry below — enough that the list is obviously scrollable, not
 * so tall that it covers the question underneath it. `min()` against `--available-height` and not
 * 18rem flat: the popup box is capped at the space the positioner actually found, with
 * `overflow-hidden`, so a list allowed to be taller than that on a short viewport is a list whose
 * last rows are cut off and cannot be scrolled to. The variable is published by the positioner and
 * inherits down to here.
 */
export const LISTBOX_LIST =
  "no-scrollbar max-h-[min(18rem,var(--available-height))] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5";

/**
 * One row. `cursor-pointer` on purpose: the primitives ship `cursor-default`, and globals.css already
 * puts a hand on every other clickable thing in the app, so a listbox row is the one place the arrow
 * would come back.
 */
export const LISTBOX_OPTION =
  "cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-hidden select-none data-highlighted:bg-brand-tint data-highlighted:text-primary data-selected:text-primary data-disabled:cursor-not-allowed data-disabled:opacity-50";

/** "No matches" / "Searching…" — the same inset as a row, so the popup doesn't change shape when empty. */
export const LISTBOX_EMPTY = "px-3 py-3 text-center text-sm text-muted-foreground";
