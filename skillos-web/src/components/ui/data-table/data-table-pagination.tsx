"use client"

import { Table } from "@tanstack/react-table"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

interface DataTablePaginationProps<TData> {
  table: Table<TData>
  /** Kept for callers that still pass it; the footer no longer shows a selection count (the bulk bar does). */
  showRowSelection?: boolean
  pageSizeOptions?: number[]
  /** Kept for callers that still pass it; the footer has one size. */
  density?: 'compact' | 'comfortable' | 'spacious'
  /** Noun in "Showing 1 to 8 of 24 {itemLabel}". */
  itemLabel?: string
  /** Show the "Rows per page" select. Off by default. */
  showPageSize?: boolean
}

/** 1 … 4 5 6 … 20, with the current page always visible. `current` and the result are 1-based. */
export function pageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const wanted = new Set([1, total, current - 1, current, current + 1])
  const pages = [...wanted].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)

  const window: (number | "ellipsis")[] = []
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) window.push("ellipsis")
    window.push(page)
  })
  return window
}

/**
 * The footer under a table: "Showing 1 to 8 of 24 items" on the left, Previous / numbered pages / Next on the
 * right. The total is `table.getRowCount()`, so a server-paged table (which sets `rowCount`) reports its real
 * total rather than the rows on the current page.
 */
export function DataTablePagination<TData>({
  table,
  pageSizeOptions = [10, 20, 30, 50, 100],
  itemLabel = "items",
  showPageSize = false,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination
  const total = table.getRowCount()
  const pageCount = table.getPageCount()
  const rowsOnPage = table.getRowModel().rows.length

  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = total === 0 ? 0 : Math.min(from + rowsOnPage - 1, total)
  const current = pageIndex + 1

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 0 ? `No ${itemLabel}` : `Showing ${from} to ${to} of ${total} ${itemLabel}`}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {showPageSize && (
          <div className="flex items-center gap-2">
            <p className="hidden text-sm font-medium sm:block">Rows per page</p>
            <Select value={`${pageSize}`} onValueChange={(value) => table.setPageSize(Number(value))}>
              <SelectTrigger className="h-8 w-fit text-sm">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {pageSizeOptions.map((option) => (
                  <SelectItem key={option} value={`${option}`}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {pageCount >= 1 && (
          <nav aria-label="Pagination" className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-md border-border bg-card text-foreground hover:bg-muted disabled:opacity-40"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>

            {pageWindow(current, pageCount).map((page, index) =>
              page === "ellipsis" ? (
                <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-sm text-muted-foreground">…</span>
              ) : (
                <Button
                  key={page}
                  variant={page === current ? "default" : "outline"}
                  aria-label={`Page ${page}`}
                  aria-current={page === current ? "page" : undefined}
                  onClick={() => table.setPageIndex(page - 1)}
                  className={cn(
                    "size-8 rounded-md p-0 text-sm font-semibold",
                    page === current
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border-border bg-card text-foreground hover:bg-muted",
                  )}
                >
                  {page}
                </Button>
              ),
            )}

            <Button
              variant="outline"
              size="icon"
              className="size-8 rounded-md border-border bg-card text-foreground hover:bg-muted disabled:opacity-40"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </nav>
        )}
      </div>
    </div>
  )
}
