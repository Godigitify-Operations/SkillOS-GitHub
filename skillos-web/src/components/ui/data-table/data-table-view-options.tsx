"use client"

import * as React from "react"
import { Table, Column } from "@tanstack/react-table"
import { Columns3, GripVertical, Eye, EyeOff, AlignJustify, List, LayoutList, Search, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"
import { humanizeColumnId } from "@/lib/data-table-utils"
import type { DataTableColumnMeta } from "./data-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export type DensityMode = 'compact' | 'comfortable' | 'spacious'

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>
  density?: DensityMode
  onDensityChange?: (density: DensityMode) => void
  /** Restore every column to the visibility its column def declares. */
  onResetColumns?: () => void
}

/** Label shown for a column: explicit meta.label, else a string header, else a humanized id. */
function getColumnLabel<TData>(column: Column<TData, unknown>): string {
  const meta = column.columnDef.meta as DataTableColumnMeta | undefined
  if (meta?.label) return meta.label
  if (typeof column.columnDef.header === 'string') return column.columnDef.header
  return humanizeColumnId(column.id)
}

const UNGROUPED = '__ungrouped__'

/** Below this many toggleable columns the list fits on screen and search is noise. */
const SEARCH_THRESHOLD = 10

const DENSITY_OPTIONS: { value: DensityMode; label: string; icon: React.ReactNode }[] = [
  { value: 'compact', label: 'Compact', icon: <AlignJustify className="h-4 w-4" /> },
  { value: 'comfortable', label: 'Comfortable', icon: <List className="h-4 w-4" /> },
  { value: 'spacious', label: 'Spacious', icon: <LayoutList className="h-4 w-4" /> },
]

const groupKeyOf = <TData,>(column: Column<TData, unknown>): string =>
  (column.columnDef.meta as DataTableColumnMeta | undefined)?.group ?? UNGROUPED

/**
 * Bucket `shown` by `meta.group`.
 *
 * Group order comes from `all` — the column defs — rather than from `shown`,
 * which carries the user's drag order: bucketing the reordered list lets a single
 * drag reshuffle whole group blocks. Empty groups are dropped so a search never
 * leaves an orphan heading, and ungrouped columns come last so they cannot read
 * as members of the heading above them.
 */
function groupColumns<TData>(
  all: Column<TData, unknown>[],
  shown: Column<TData, unknown>[]
): [string, Column<TData, unknown>[]][] {
  const groups = new Map<string, Column<TData, unknown>[]>()
  for (const column of all) {
    const key = groupKeyOf(column)
    if (!groups.has(key)) groups.set(key, [])
  }
  for (const column of shown) {
    groups.get(groupKeyOf(column))?.push(column)
  }

  const entries = Array.from(groups.entries()).filter(
    ([key, columns]) => key !== UNGROUPED && columns.length > 0
  )
  const ungrouped = groups.get(UNGROUPED)
  if (ungrouped?.length) entries.push([UNGROUPED, ungrouped])
  return entries
}

/**
 * Everything the open menu needs to render its column list, in one pass.
 *
 * Kept out of the component body because it is worth nothing while the menu is
 * shut — see the call site.
 */
function buildListing<TData>(
  reorderableColumns: Column<TData, unknown>[],
  currentOrder: string[],
  query: string
) {
  // Rank lookups go through a Map: `currentOrder.indexOf()` inside the
  // comparator made this sort O(n² log n).
  const rank = new Map(currentOrder.map((id, index) => [id, index]))
  const orderedColumns =
    currentOrder.length === 0
      ? reorderableColumns
      : [...reorderableColumns].sort((a, b) => {
          const aIndex = rank.get(a.id) ?? -1
          const bIndex = rank.get(b.id) ?? -1
          // If not in order array, keep original position
          if (aIndex === -1 && bIndex === -1) return 0
          if (aIndex === -1) return 1
          if (bIndex === -1) return -1
          return aIndex - bIndex
        })

  // Search and grouping are presentation-only — drag/drop and toggling still
  // operate against the full column set. The id is matched alongside the label
  // so a column whose header is a component is still findable by its field name.
  const searchedColumns = query
    ? orderedColumns.filter((column) =>
        `${getColumnLabel(column)} ${column.id}`.toLowerCase().includes(query)
      )
    : orderedColumns

  const groupedColumns = groupColumns(reorderableColumns, searchedColumns)

  return {
    groupedColumns,
    matchCount: searchedColumns.length,
    hasNamedGroups: groupedColumns.some(([key]) => key !== UNGROUPED),
    hiddenCount: orderedColumns.filter((column) => !column.getIsVisible()).length,
  }
}

export function DataTableViewOptions<TData>({
  table,
  density = 'comfortable',
  onDensityChange,
  onResetColumns,
}: DataTableViewOptionsProps<TData>) {
  const [draggedColumn, setDraggedColumn] = React.useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  // Get columns that can be toggled/reordered. `getCanHide()` already excludes select/expand/actions
  // on its own — those set `enableHiding: false` — so nothing here needs to require an `accessorFn`.
  // An earlier version did require one, which meant any `id`-only column with just a custom `cell`
  // (a common pattern for columns that render a pill, avatar, etc.) silently never appeared in this
  // list — often leaving only one or two of a table's columns toggleable.
  // Leaf columns, not top-level ones: a header group has no accessor of its own,
  // so reading `getAllColumns()` leaves every column under a group out of the
  // list. With `meta.defaultHidden` cascading from a group def to its leaves,
  // that combination hides those columns with no control left to restore them.
  const reorderableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide())

  // Get current column order from table state, or use default order
  const currentOrder = table.getState().columnOrder

  // Only worth surfacing search once the list is long enough to scroll. Read off
  // the unordered list — ordering never changes the count.
  const showSearch = reorderableColumns.length > SEARCH_THRESHOLD
  // Guarded on showSearch so a query can never outlive the box used to type it.
  const query = showSearch ? search.trim().toLowerCase() : ""

  // Ordering, searching and grouping feed nothing but the menu's contents, and
  // DataTable renders this component unmemoized — so without this gate the whole
  // column set would be sorted and bucketed on every sort, filter and page click
  // with the menu shut. Null here means "menu closed", and the contents below
  // are skipped wholesale.
  const listing = open ? buildListing(reorderableColumns, currentOrder, query) : null

  // The menu popup captures focus and this menu holds no DropdownMenuItems for
  // its arrow-key navigation to land on — so unless focus is moved onto a real
  // control, nothing in here is reachable from the keyboard.
  React.useEffect(() => {
    if (!open || !showSearch) return
    const frame = requestAnimationFrame(() => searchInputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open, showSearch])

  const handleDragStart = (e: React.DragEvent, columnId: string) => {
    setDraggedColumn(columnId)
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", columnId)
  }

  /**
   * The list is rendered as one block per `meta.group`, and those blocks are
   * emitted in column-def order — never in drag order, deliberately, so that
   * moving one column cannot reshuffle whole groups. A column dropped into
   * another group's block therefore snaps back on the next render while the
   * table keeps the new order, leaving the picker contradicting the table it
   * controls. Confine moves to the column's own group rather than let the two
   * disagree.
   */
  const canMoveOnto = (sourceId: string, targetId: string) => {
    if (targetId === sourceId) return false
    const groupOf = (id: string) => {
      const column = reorderableColumns.find((c) => c.id === id)
      return column ? groupKeyOf(column) : UNGROUPED
    }
    return groupOf(sourceId) === groupOf(targetId)
  }

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault()
    if (!draggedColumn || !canMoveOnto(draggedColumn, columnId)) {
      // No insertion indicator on a target that will refuse the drop.
      e.dataTransfer.dropEffect = "none"
      setDragOverColumn(null)
      return
    }
    e.dataTransfer.dropEffect = "move"
    setDragOverColumn(columnId)
  }

  const handleDragLeave = () => {
    setDragOverColumn(null)
  }

  const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault()

    if (!draggedColumn || !canMoveOnto(draggedColumn, targetColumnId)) {
      setDraggedColumn(null)
      setDragOverColumn(null)
      return
    }

    // Get all column IDs in their current order
    const allColumns = table.getAllLeafColumns()
    const allColumnIds = allColumns.map(col => col.id)

    // Get current order or use all column IDs as default
    const newOrder = currentOrder.length > 0
      ? [...currentOrder]
      : [...allColumnIds]

    // Ensure all columns are in the order array
    allColumnIds.forEach(id => {
      if (!newOrder.includes(id)) {
        newOrder.push(id)
      }
    })

    // Find indices
    const draggedIndex = newOrder.indexOf(draggedColumn)
    const targetIndex = newOrder.indexOf(targetColumnId)

    if (draggedIndex !== -1 && targetIndex !== -1) {
      // Remove dragged item
      newOrder.splice(draggedIndex, 1)
      // Insert at target position
      newOrder.splice(targetIndex, 0, draggedColumn)

      // Update table column order
      table.setColumnOrder(newOrder)
    }

    setDraggedColumn(null)
    setDragOverColumn(null)
  }

  const handleDragEnd = () => {
    setDraggedColumn(null)
    setDragOverColumn(null)
  }

  return (
    <TooltipProvider delay={300}>
      {/* Clearing the query on close keeps a stale filter from greeting the user
          on reopen — and from surviving a drop below the search threshold, where
          there would be no box left to clear it with. */}
      <DropdownMenu
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setSearch("")
        }}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    aria-label="View options"
                  />
                }
              />
            }
          >
            <Columns3 className="h-4 w-4" />
          </TooltipTrigger>
          <TooltipContent>
            <p>View options</p>
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-[260px]">
          {/* Density Section */}
          {onDensityChange && (
            <>
              <div className="flex items-center justify-between px-2 py-1.5">
                <span className="text-sm font-semibold">Density</span>
                <div className="flex items-center gap-0.5">
                  {DENSITY_OPTIONS.map((option) => (
                    <Tooltip key={option.value}>
                      <TooltipTrigger
                        render={
                          <button
                            className={cn(
                              "flex items-center justify-center h-7 w-7 rounded-sm",
                              "hover:bg-accent hover:text-accent-foreground",
                              "transition-colors",
                              density === option.value && "bg-accent text-primary shadow-sm"
                            )}
                            onClick={() => onDensityChange(option.value)}
                          />
                        }
                      >
                        {React.cloneElement(
                          option.icon as React.ReactElement<{ className?: string }>,
                          { className: "h-3.5 w-3.5" }
                        )}
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p>{option.label}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </div>
              <DropdownMenuSeparator />
            </>
          )}

          {/* Columns Section — only built while the menu is open. */}
          {listing && (
          <>
          {/* `DropdownMenuGroup` is load-bearing, not tidiness: `DropdownMenuLabel` is Base UI's
              `Menu.GroupLabel`, which throws "MenuGroupContext is missing" outside a group. */}
          <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between gap-2">
            <span className="flex items-baseline gap-2">
              <span>Columns</span>
              {listing.hiddenCount > 0 && (
                <span className="text-xs text-muted-foreground font-normal" aria-live="polite">
                  {listing.hiddenCount} hidden
                </span>
              )}
            </span>
            {onResetColumns && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      aria-label="Reset to default columns"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onResetColumns()
                      }}
                    />
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Reset to default columns</p>
                </TooltipContent>
              </Tooltip>
            )}
          </DropdownMenuLabel>
          </DropdownMenuGroup>

          {showSearch && (
            <div className="px-2 pb-1.5">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search columns…"
                  aria-label="Search columns"
                  className="h-7 pl-7 text-sm"
                  // The menu swallows printable keys for typeahead, which would
                  // otherwise make this input impossible to type in.
                  onKeyDown={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}

          <DropdownMenuSeparator />
          <div className="max-h-[320px] overflow-y-auto">
            {query && listing.matchCount === 0 && (
              <p className="px-2 py-3 text-sm text-muted-foreground text-center">
                No columns match “{search.trim()}”.
              </p>
            )}
            {listing.groupedColumns.map(([groupKey, columnsInGroup]) => (
              <React.Fragment key={groupKey}>
                {listing.hasNamedGroups && (
                  <div className="px-2 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {groupKey === UNGROUPED ? 'Other' : groupKey}
                  </div>
                )}
                {columnsInGroup.map((column) => {
                  const isVisible = column.getIsVisible()
                  const isDragging = draggedColumn === column.id
                  const isDragOver = dragOverColumn === column.id
                  // Resolved once: the visible text and the accessible name have
                  // to match (WCAG 2.5.3), and two call sites can drift.
                  const label = getColumnLabel(column)

                  return (
                    <div
                      key={column.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, column.id)}
                      onDragOver={(e) => handleDragOver(e, column.id)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, column.id)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        "flex items-center gap-2 px-2 py-1.5 text-sm cursor-move select-none rounded-sm",
                        "hover:bg-accent hover:text-accent-foreground",
                        isDragging && "opacity-50 bg-muted",
                        isDragOver && "border-t-2 border-primary"
                      )}
                    >
                      <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      {/* No `capitalize` here: the accessible name below uses the
                          raw label, and the two have to match (WCAG 2.5.3). */}
                      <span className="flex-1 truncate">{label}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 hover:bg-transparent"
                        aria-pressed={isVisible}
                        aria-label={`${isVisible ? 'Hide' : 'Show'} ${label}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          column.toggleVisibility(!isVisible)
                        }}
                      >
                        {isVisible ? (
                          <Eye className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
          </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  )
}
