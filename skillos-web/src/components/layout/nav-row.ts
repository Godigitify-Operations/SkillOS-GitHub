/**
 * The row styles matching Figma Node #338:5721:
 * - 280px sidebar layout
 * - Solid blue pill (#2F49E2) for the active item
 * - Rounded-xl (12px) pill shape with 16px icons
 */
export const NAV_ROW =
  "flex w-full cursor-pointer items-center gap-3.5 rounded-md px-3.5 py-2.5 text-xs font-medium transition-colors";

export const NAV_ROW_IDLE =
  "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900";

/**
 * The active row is a solid vibrant blue (#2F49E2) pill with white text, matching Figma.
 */
export const NAV_ROW_ACTIVE =
  "bg-[#2F49E2] text-white font-semibold shadow-xs hover:bg-[#2F49E2] hover:text-white";

export const NAV_ICON = "size-4 shrink-0";
