"use client";

import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * The pager under a listing: "3 of 87", Previous, a windowed run of page numbers, Next, and how many
 * cards/rows to a page.
 *
 * Generic on purpose and living in `components/shared/` rather than in a feature: every admin
 * table and every learner listing is the same control with different nouns, and a second copy of
 * this is how the two end up drifting — see the same argument written out in
 * `components/shared/filter-chip.tsx`. `ariaLabel` and `pageSizeOptions` are the only two things that
 * differ between callers; everything else is policy this file owns for both.
 *
 * ## It is shadcn's `pagination`, not a hand-rolled one
 *
 * `components/ui/pagination.tsx` came from `shadcn add pagination` and owns the markup and the
 * dressing — the `<nav>`, the list, the button variants, the active state, the ellipsis. What is
 * left here is the policy the primitive has no opinion on: **which** numbers to draw, what each one
 * links to, and what a click does. That is the same division `components/form/multi-select.tsx`
 * makes against the combobox, and for the same reason: a generated component can be regenerated,
 * and anything hand-written inside it is lost the next time it is.
 *
 * ## The page numbers are real links
 *
 * `PaginationLink` renders an `<a>`, and it is given an honest `href` — `?page=4` with the current
 * filters preserved. That buys three things a `<button>` could not: middle-click and ⌘-click open a
 * page in a new tab, the status bar shows where a number goes, and on a public listing a crawler can
 * walk the whole thing without running any script.
 *
 * An ordinary left-click is then intercepted: `preventDefault` and a `pushState`, so no request is
 * made for a route whose server half cannot change. **`isModified` is what keeps the first three
 * things true** — a handler that swallowed every click would turn the anchors back into buttons
 * wearing an `href`.
 *
 * ## Previous and Next when there is nowhere to go
 *
 * They lose their `href` and gain `aria-disabled`. An `<a>` with no `href` is not focusable and not
 * clickable, which is the honest way to disable a link — `pointer-events: none` alone still leaves
 * it in the tab order announcing a destination it will not go to.
 *
 * ## Why the page size lives here
 *
 * It changes the shape of *this control* rather than the results, and it is only meaningful once
 * there is more than one page. Beside the filters it would read as something that narrows the list.
 */

interface Props {
  page: number;
  totalPages: number;
  pageSize: number;
  pageSizeOptions: readonly number[];
  /** Where page `n` lives, filters and all — each feature's own `hrefForPage` in `data/queries.ts`. */
  hrefForPage: (page: number) => string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /** Dims the control while the next page is in flight — see `keepPreviousData` in `queries.ts`. */
  busy?: boolean;
  /**
   * Names what is being paged. The primitive's `<nav>` is labelled "pagination", which is ambiguous
   * the moment a second listing appears on a page.
   */
  ariaLabel: string;
}

export function PaginationBar({
  page,
  totalPages,
  pageSize,
  pageSizeOptions,
  hrefForPage,
  onPageChange,
  onPageSizeChange,
  busy = false,
  ariaLabel,
}: Props) {
  const items = paginationItems(page, totalPages);

  /** Let the browser have the ones the browser does better. */
  const navigate = (event: React.MouseEvent, target: number) => {
    if (isModified(event)) return;
    event.preventDefault();
    onPageChange(target);
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-2xl bg-card px-4 py-3 ring-1 ring-border/60 transition-opacity sm:justify-between",
        busy && "opacity-60",
      )}
    >
      <p className="text-xs font-medium text-muted-foreground">
        {page} of {totalPages}
      </p>

      {/* `mx-auto` comes off for the same reason the wrapper is a flex row: this sits between two
          other things rather than centred in the width. */}
      <Pagination aria-label={ariaLabel} className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              {...AS_LINK}
              href={page > 1 ? hrefForPage(page - 1) : undefined}
              aria-disabled={page <= 1 || undefined}
              className={cn(page <= 1 && "pointer-events-none opacity-35")}
              onClick={(event) => navigate(event, page - 1)}
            />
          </PaginationItem>

          {items.map((item, index) =>
            item === ELLIPSIS ? (
              // Keyed on position: there are two of these and they are not otherwise distinguishable.
              <PaginationItem key={`gap-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <PaginationLink
                  {...AS_LINK}
                  href={hrefForPage(item)}
                  isActive={item === page}
                  aria-label={`Page ${item}`}
                  onClick={(event) => navigate(event, item)}
                >
                  {item}
                </PaginationLink>
              </PaginationItem>
            ),
          )}

          <PaginationItem>
            <PaginationNext
              {...AS_LINK}
              href={page < totalPages ? hrefForPage(page + 1) : undefined}
              aria-disabled={page >= totalPages || undefined}
              className={cn(page >= totalPages && "pointer-events-none opacity-35")}
              onClick={(event) => navigate(event, page + 1)}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`${pageSize} per page`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {pageSize}
          <span className="font-normal text-muted-foreground">/ page</span>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" side="top" sideOffset={6} className="w-32 p-1.5">
          <DropdownMenuRadioGroup
            value={String(pageSize)}
            onValueChange={(value: string) => onPageSizeChange(Number(value))}
          >
            {pageSizeOptions.map((size) => (
              <DropdownMenuRadioItem key={size} value={String(size)} className="py-1.5 pl-2">
                {size} per page
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/**
 * Put the anchor's own semantics back.
 *
 * `PaginationLink` renders its `<a>` through Base UI's `Button` with `nativeButton={false}`, which
 * is how the button *styling* reaches a non-button element — but it also stamps `role="button"` and
 * `tabIndex={0}` on it, because that is what a non-native button needs. On an `<a href>` it is a
 * downgrade: a screen reader announces "button", so the one control that can be opened in a new tab
 * is the one that does not say so. Verified in the delivered HTML before this was added.
 *
 * `tabIndex={undefined}` drops the redundant attribute; an anchor with an `href` is already in the
 * tab order, and one without an `href` (the disabled Previous) should not be.
 *
 * Overridden here rather than in `components/ui/pagination.tsx`, which is generated — anything
 * hand-written in there is lost the next time `shadcn add` touches it.
 */
const AS_LINK = { role: "link", tabIndex: undefined } as const;

/**
 * A click the browser should handle itself rather than one we turn into a `pushState`.
 *
 * Any modifier means the user asked for something other than "go there in this tab" — a new tab, a
 * new window, a download. `button !== 0` catches a middle-click in the browsers that report it here.
 */
function isModified(event: React.MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

export const ELLIPSIS = "ellipsis" as const;

export type PaginationItemValue = number | typeof ELLIPSIS;

/**
 * Which page numbers to draw: **the first, the last, and a run around the current one**, with gaps
 * marked by an ellipsis.
 *
 * At most seven slots, which is what keeps the row a fixed width as you walk through it — a pager
 * that renders one button per page is fine at 5 pages and unusable at 87.
 *
 * The first and last are always present and always clickable, which is what makes the double-chevron
 * "jump to the end" buttons unnecessary: the end is already on screen as a number.
 *
 *   3 of 3   → [1, 2, 3]
 *   1 of 87  → [1, 2, 3, 4, 5, …, 87]
 *   40 of 87 → [1, …, 39, 40, 41, …, 87]
 *   87 of 87 → [1, …, 83, 84, 85, 86, 87]
 *
 * The two `EDGE` branches are not an optimisation. Without them, page 2 of 87 would render
 * [1, …, 1, 2, 3, …, 87] — a duplicate 1 and an ellipsis spanning nothing.
 */
const SLOTS = 7;
const EDGE = 4;

export function paginationItems(page: number, totalPages: number): PaginationItemValue[] {
  if (totalPages <= SLOTS) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (page <= EDGE) {
    return [1, 2, 3, 4, 5, ELLIPSIS, totalPages];
  }

  if (page >= totalPages - EDGE + 1) {
    return [1, ELLIPSIS, ...range(totalPages - 4, totalPages)];
  }

  return [1, ELLIPSIS, page - 1, page, page + 1, ELLIPSIS, totalPages];
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}
