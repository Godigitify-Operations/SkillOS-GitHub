"use client"

import * as React from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ExpandedState,
  GroupingState,
  PaginationState,
  RowSelectionState,
  SortingState,
  VisibilityState,
  OnChangeFn,
  TableState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getGroupedRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  Row,
} from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import { Download, ChevronDown, ChevronRight, ListFilter, Maximize, Minimize, MoreVertical, RotateCcw, WrapText, ArrowLeftRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { humanizeColumnId, escapeCSVValue } from "@/lib/data-table-utils"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { DataTablePagination } from "./data-table-pagination"
import { DataTableToolbar } from "./data-table-toolbar"
import { DataTableFilterIndicator } from "./data-table-filter-indicator"
import { DataTableViewOptions } from "./data-table-view-options"
import { DataTableColumnFilter, ColumnFilterType, ColumnFilterOption } from "./data-table-column-filter"
import { DataTableBulkActions, BulkAction } from "./data-table-bulk-actions"
import { DataTableDetailPanel } from "./data-table-detail-panel"
import { DataTableColumnHeader } from "./data-table-column-header"
import { usePersistedComplexState } from "@/lib/use-persisted-state"
import { DataTableProvider } from "./data-table-context"

// Re-export for convenience
export type { BulkAction }
export { DataTableColumnHeader }
import { NoDataEmptyState, NoResultsEmptyState } from "./data-table-empty-state"
import {
  type AggregationFn,
  type ColumnAggregationConfig,
  aggregationFunctions,
  extractNumericValues,
  formatAggregationValue,
} from "./data-table-aggregations"

// Re-export aggregation types for convenience
export type { AggregationFn, ColumnAggregationConfig }

// ============================================================================
// LOADING SKELETON
// ============================================================================
// Not part of the shared `ui/skeleton` primitive — it is specific to how the
// data table lays out its loading state, so it stays local rather than
// growing the shared component's surface.

interface DataTableSkeletonProps {
  columns?: number
  rows?: number
  showCheckbox?: boolean
}

/**
 * Deterministic stand-in for `Math.random()`: same `seed` always produces the same width, so the
 * skeleton's "varied bar lengths" look doesn't depend on when/where it renders. `Math.random()` here
 * previously produced a different width on the server render than on the client's, which React reports
 * as a hydration mismatch — invisible while this skeleton was dead code (nothing passed `isLoading`),
 * live the moment something does.
 */
function pseudoWidth(seed: number, min: number, max: number): number {
  const fraction = ((seed * 9301 + 49297) % 233280) / 233280
  return min + fraction * (max - min)
}

function DataTableSkeleton({
  columns = 5,
  rows = 5,
  showCheckbox = true,
}: DataTableSkeletonProps) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-4 px-4 py-3 border-b">
        {showCheckbox && <Skeleton className="h-4 w-4" />}
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-4"
            style={{ width: `${pseudoWidth(i + 1, 60, 140)}px` }}
          />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex items-center gap-4 px-4 py-4 border-b last:border-b-0"
        >
          {showCheckbox && <Skeleton className="h-4 w-4" />}
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton
              key={colIndex}
              className="h-4"
              style={{
                width: colIndex === 0
                  ? `${pseudoWidth(rowIndex * columns + colIndex + 1, 120, 220)}px`
                  : `${pseudoWidth(rowIndex * columns + colIndex + 1, 60, 120)}px`
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// TYPES
// ============================================================================

export interface ColumnFilterConfig {
  type: ColumnFilterType
  options?: ColumnFilterOption[]
  placeholder?: string
  showCounts?: boolean
}

export interface TableAction {
  id: string
  label: string
  icon?: React.ReactNode
  onClick: () => void
  disabled?: boolean
  variant?: 'default' | 'destructive'
}

/**
 * Column metadata DataTable understands, supplied via `ColumnDef.meta`.
 *
 * @example
 * ```tsx
 * const columns: ColumnDef<Person>[] = [
 *   { accessorKey: 'name', header: 'Name' },
 *   // Offered in the column picker under "Details", off until someone asks for it.
 *   {
 *     accessorKey: 'jobTitle',
 *     meta: { label: 'Job Title', defaultHidden: true, group: 'Details' } satisfies DataTableColumnMeta,
 *   },
 * ]
 *
 * <DataTable columns={columns} data={people} persistenceKey="people" />
 * ```
 */
export interface DataTableColumnMeta {
  /** Display name used by the column picker and the default CSV export header. */
  label?: string
  /**
   * Start hidden until the user enables the column in the picker.
   *
   * Only applies while the user has expressed no preference for the column.
   * Once they toggle it, their choice is persisted and always wins.
   *
   * The default is resolved at render and never written to storage, so dropping
   * the flag in a later release brings the column back for everyone who never
   * touched it.
   */
  defaultHidden?: boolean
  /**
   * Optional heading used to group this column in the picker.
   *
   * Unlike `defaultHidden`, this does not cascade: the picker only ever lists
   * leaf columns, so a `group` declared on a grouped column def is not inherited
   * by its children. Declare it on each leaf.
   */
  group?: string
}

/**
 * Resolve the id TanStack will assign to a column def.
 *
 * Mirrors `createColumn` in @tanstack/table-core: an explicit `id` wins, then
 * `accessorKey` with dots replaced by underscores (a dotted key is a deep read
 * and the dots cannot survive in a state key), then a string `header`. A def
 * with none of those has no stable id and yields "".
 *
 * Diverging from TanStack here is silent and expensive: the derived id is what
 * `VisibilityState`, `columnOrder` and `table.getColumn()` are all keyed by, so
 * a mismatch makes a lookup miss rather than fail loudly.
 */
function getColumnDefId<TData, TValue>(column: ColumnDef<TData, TValue>): string {
  const explicitId = (column as { id?: string }).id
  if (explicitId !== undefined) return explicitId

  const accessorKey = (column as { accessorKey?: string | number }).accessorKey
  if (accessorKey !== undefined) return String(accessorKey).replace(/\./g, "_")

  return typeof column.header === "string" ? column.header : ""
}

/** Every id a column set contributes, descending into grouped column defs. */
function collectColumnDefIds<TData, TValue>(
  columns: ColumnDef<TData, TValue>[]
): string[] {
  const ids: string[] = []
  for (const column of columns) {
    const id = getColumnDefId(column)
    if (id) ids.push(id)
    const children = (column as { columns?: ColumnDef<TData, TValue>[] }).columns
    if (children?.length) ids.push(...collectColumnDefIds(children))
  }
  return ids
}

/**
 * Build the `VisibilityState` implied by `meta.defaultHidden` across a column set.
 *
 * Returned entries are all `false`. Columns without `defaultHidden` are omitted
 * entirely rather than set to `true`, because an absent key is what TanStack
 * treats as "no preference recorded" — which is exactly what lets a later user
 * toggle take precedence.
 *
 * Grouped column defs are walked to their leaves, since a group column's
 * visibility is derived from its children rather than stored against its own id.
 * `defaultHidden` on a group therefore hides every column beneath it.
 *
 * @example
 * ```tsx
 * const columns: ColumnDef<Person>[] = [
 *   { accessorKey: 'name' },
 *   { accessorKey: 'jobTitle', meta: { defaultHidden: true } },
 * ]
 *
 * function People({ data }: { data: Person[] }) {
 *   // Seed once, then own the state — DataTable will not seed a controlled table.
 *   //
 *   // Keep this seed in memory. Writing it to storage records a `false` that is
 *   // indistinguishable from a real user preference, which pins the column hidden
 *   // for that user even after `defaultHidden` is dropped from the column def.
 *   // Persist only the ids the user actually toggled.
 *   const [columnVisibility, setColumnVisibility] = React.useState(() =>
 *     deriveDefaultHiddenVisibility(columns)
 *   )
 *
 *   return (
 *     <DataTable
 *       columns={columns}
 *       data={data}
 *       state={{ columnVisibility }}
 *       onColumnVisibilityChange={setColumnVisibility}
 *     />
 *   )
 * }
 * ```
 */
export function deriveDefaultHiddenVisibility<TData, TValue>(
  columns: ColumnDef<TData, TValue>[]
): VisibilityState {
  const visibility: VisibilityState = {}

  const walk = (defs: ColumnDef<TData, TValue>[], inheritedHidden: boolean) => {
    for (const column of defs) {
      const hidden =
        inheritedHidden ||
        (column.meta as DataTableColumnMeta | undefined)?.defaultHidden === true
      const children = (column as { columns?: ColumnDef<TData, TValue>[] }).columns
      if (children?.length) {
        walk(children, hidden)
        continue
      }
      if (!hidden) continue
      const id = getColumnDefId(column)
      if (!id) continue

      // Only seed-hide what the column picker will list, or the column goes off
      // screen with no control left to bring it back. The picker skips columns
      // that cannot be hidden and columns with no accessor (actions, selection).
      const hasAccessor =
        (column as { accessorKey?: unknown }).accessorKey !== undefined ||
        typeof (column as { accessorFn?: unknown }).accessorFn === "function"
      if (column.enableHiding === false || !hasAccessor) {
        console.warn(
          `[DataTable] Ignoring meta.defaultHidden on column "${id}": the column picker cannot list it, so it could never be shown again. ` +
            (column.enableHiding === false
              ? "Remove enableHiding: false to make it hideable."
              : "Only columns with an accessorKey or accessorFn can be toggled.")
        )
        continue
      }

      visibility[id] = false
    }
  }

  walk(columns, false)
  return visibility
}

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]

  // Search & Filter
  searchPlaceholder?: string
  searchColumn?: string
  searchClassName?: string
  toolbarActions?: React.ReactNode

  // Column filters configuration
  enableColumnFilters?: boolean
  initialShowColumnFilters?: boolean
  columnFilterConfig?: Record<string, ColumnFilterConfig>

  // Display options
  showPagination?: boolean
  showToolbar?: boolean
  /** Hide just the toolbar's search input, keeping density/column-picker/filter-toggle/fullscreen visible. Defaults to true. Set false when a caller renders its own search (e.g. in the `header` slot) so the two don't duplicate. */
  showToolbarSearch?: boolean
  pageSize?: number
  pageSizeOptions?: number[]
  enableDensity?: boolean
  defaultDensity?: 'compact' | 'comfortable' | 'spacious'
  enableFullScreen?: boolean
  enableCellWrapping?: boolean // Enable text wrapping in cells (default: false, text will be truncated)
  enableCellWrappingToggle?: boolean // Show toggle in View Options for cell wrapping
  striped?: boolean // Enable striped rows

  // Advanced features (modular - enable as needed)
  enableRowSelection?: boolean
  enableMultiRowSelection?: boolean
  enableColumnResizing?: boolean
  /** Whether columns may be pinned left/right at all. Defaults to true (TanStack's own default) — pass false to remove pinning entirely. */
  enableColumnPinning?: boolean
  enableRowExpansion?: boolean
  enableGrouping?: boolean
  enableExport?: boolean
  enableStickyHeader?: boolean
  maxHeight?: string | number // When set, constrains the table height and enables vertical scrolling with sticky headers (e.g. "500px", "calc(100vh - 200px)")
  enableVirtualization?: boolean // Enable row virtualization for performance with large datasets
  virtualItemHeight?: number // Expected height of each row for virtualization (default: 40)

  // Grouping
  groupableColumns?: string[] // Column IDs that can be grouped

  // Row expansion
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode
  getRowCanExpand?: (row: Row<TData>) => boolean

  // Callbacks
  onRowClick?: (row: TData) => void
  onRowSelectionChange?: (selectedRows: TData[]) => void
  onFilteredRowCountChange?: (filteredCount: number, totalCount: number) => void
  onExport?: (data: TData[]) => void

  // Controlled State Callbacks
  onPaginationChange?: OnChangeFn<PaginationState>
  onSortingChange?: OnChangeFn<SortingState>
  onColumnFiltersChange?: OnChangeFn<ColumnFiltersState>
  onColumnVisibilityChange?: OnChangeFn<VisibilityState>
  onColumnSizingChange?: OnChangeFn<Record<string, number>>
  onColumnOrderChange?: OnChangeFn<ColumnOrderState>
  onColumnPinningChange?: OnChangeFn<ColumnPinningState>
  onExpandedChange?: OnChangeFn<ExpandedState>
  onGroupingChange?: OnChangeFn<GroupingState>
  onGlobalFilterChange?: OnChangeFn<string>
  onDensityChange?: (density: 'compact' | 'comfortable' | 'spacious') => void
  /**
   * Raw row-selection map. Use this to lift the rowSelection state across multiple tables.
   * The existing `onRowSelectionChange` returns the resolved row data — keep using it
   * for "give me the selected items"; use `onRowSelectionStateChange` when you need the
   * map itself to feed back into `state.rowSelection`.
   */
  onRowSelectionStateChange?: OnChangeFn<RowSelectionState>

  /**
   * Controlled density. When provided, takes precedence over the persisted/default density.
   * Pair with `onDensityChange` for two-way binding so consumers can lift density across
   * multiple tables (e.g. several DataTables on the same page sharing a single View Options menu).
   */
  density?: 'compact' | 'comfortable' | 'spacious'

  // Styling
  rowClassName?: (row: TData) => string
  expandedRowClassName?: string
  headerClassName?: string
  className?: string

  /** Rendered inside the card, above the toolbar and the table (a listing's filter tabs and search live here). */
  header?: React.ReactNode
  /** Noun in the pagination footer's "Showing 1 to 8 of 24 {itemLabel}". Defaults to "items". */
  itemLabel?: string
  /**
   * Stable row identity. Without it, row selection is keyed by row index, so a refetch or a page change would
   * leave the selection pointing at different rows. Server-paged tables should always pass this.
   */
  getRowId?: (row: TData, index: number) => string
  /** Show the "Rows per page" select in the footer. Off by default; the listing design has none. */
  showPageSizeSelect?: boolean

  // Initial state
  initialColumnPinning?: ColumnPinningState
  initialSorting?: SortingState

  // Export
  exportFilename?: string
  exportColumns?: string[] // Column IDs to include in export
  /**
   * Restrict the built-in CSV export to currently visible columns.
   *
   * Defaults to `false`, preserving the historical behaviour of exporting every
   * accessor column regardless of visibility. Ignored when `exportColumns` is
   * supplied explicitly. Hiding every column exports nothing rather than an
   * empty file.
   *
   * Columns are emitted in column-def order, and rows in filtered order across
   * every page — neither follows the on-screen sort or column order.
   *
   * @example
   * ```tsx
   * // "Export" writes only what the user currently has on screen.
   * <DataTable
   *   columns={columns}
   *   data={people}
   *   enableExport
   *   exportVisibleOnly
   *   exportFilename="people.csv"
   * />
   * ```
   */
  exportVisibleOnly?: boolean

  // Loading & Empty states
  isLoading?: boolean
  /**
   * Plural entity noun used to build default empty-state copy
   * (`No documents yet`). This is not a heading. Passing a sentence such as
   * `"No documents yet"` renders `"No No documents yet yet"`.
   *
   * Prefer this over `emptyStateTitle`. Override generated sentences with
   * `emptyStateHeading`, `emptyStateDescription`, and `emptyStateActionLabel`.
   *
   * @example
   * ```tsx
   * <DataTable
   *   columns={columns}
   *   data={files}
   *   emptyStateEntityName="documents"
   *   emptyStateDescription="Upload a file to get started."
   *   emptyStateActionLabel="Upload"
   *   onEmptyStateAction={openUpload}
   * />
   * ```
   */
  emptyStateEntityName?: string
  /**
   * Alias of `emptyStateEntityName` kept so existing call sites keep working.
   * Treated as an entity noun, not a heading.
   */
  emptyStateTitle?: string
  /**
   * Empty-state heading used as-is. When omitted, the heading is
   * `No {emptyStateEntityName} yet`.
   *
   * @example
   * ```tsx
   * <DataTable
   *   columns={columns}
   *   data={[]}
   *   emptyStateHeading="Your library is empty"
   *   emptyStateDescription="Upload a file to get started."
   * />
   * ```
   */
  emptyStateHeading?: string
  /**
   * Empty-state description used as-is. When omitted, defaults to
   * `Get started by adding your first {singular}.` Pass this on upload
   * surfaces so the copy does not assume create vs upload.
   */
  emptyStateDescription?: string
  onEmptyStateAction?: () => void
  /** Action button label. When omitted, defaults to `Add {singular}`. */
  emptyStateActionLabel?: string

  // Keyboard navigation
  enableKeyboardNavigation?: boolean

  // Persistence
  persistenceKey?: string // Key for localStorage persistence (table identifier)
  appId?: string // Optional app identifier to namespace storage across multiple apps

  // Bulk actions
  bulkActions?: BulkAction<TData>[]

  // Table-level actions (shown in Actions dropdown)
  tableActions?: TableAction[]

  // Detail panel
  enableDetailPanel?: boolean
  detailPanelPosition?: 'right' | 'bottom' | 'modal'
  detailPanelWidth?: number | string
  renderDetailPanel?: (row: TData, close: () => void) => React.ReactNode
  getDetailPanelTitle?: (row: TData) => string
  getDetailPanelSubtitle?: (row: TData) => string

  // Manual/Server-side Control
  manualPagination?: boolean
  manualSorting?: boolean
  /**
   * Server already filtered `data` — skip TanStack's own client-side column-filter matching.
   * Without this, a manually-paginated table would filter its already-filtered current page
   * a second time (harmless when the semantics agree, but silently wrong the moment they don't,
   * and it makes the "N of M results" count reflect the page, not the true match count).
   * Pair with a controlled `columnFilters` (via `state`/`onColumnFiltersChange`) translated into
   * the server request, the same way `manualSorting` callers already translate `sorting`.
   */
  manualFiltering?: boolean
  rowCount?: number
  pageCount?: number
  state?: Partial<TableState>

  // Mobile specific
  renderMobileItem?: (row: TData, openDetail?: () => void) => React.ReactNode
  mobileView?: 'table' | 'card'
  mobileCardTitleColumn?: string // Column ID to use as card title

  // Filter indicator
  /** Show active filter indicator between toolbar and table. Defaults to true. Hide it with false. */
  showFilterIndicator?: boolean
  /** Human-readable column labels for the filter indicator badges (e.g. { status: 'Status', type: 'Item Type' }) */
  columnLabels?: Record<string, string>

  // Pivot/Aggregation features
  enablePivot?: boolean // Enable pivot mode UI (shows totals row when aggregations configured)
  pivotRowFields?: string[] // Fields to group rows by (uses existing grouping)
  pivotColumnField?: string // Field to pivot into columns (optional, advanced feature)
  aggregations?: ColumnAggregationConfig[] // Value aggregations to calculate
  showTotalsRow?: boolean // Show grand totals row at bottom
  showSubtotals?: boolean // Show subtotals for each group
  totalsRowLabel?: string // Label for the totals row (default: "Total")
  onAggregationsChange?: (aggregations: ColumnAggregationConfig[]) => void // Callback when aggregations change
}

// ============================================================================
// HELPER: Selection Column
// ============================================================================

export function getSelectionColumn<TData>(): ColumnDef<TData> {
  return {
    id: "select",
    enableGrouping: false,
    header: ({ table }) => (
      <div className="flex items-center justify-center min-w-[16px]">
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={
            !table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value)}
          aria-label="Select all"
          className="flex-shrink-0"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center min-w-[16px]">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value)}
          aria-label="Select row"
          onClick={(e) => e.stopPropagation()}
          className="flex-shrink-0"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
    enableColumnFilter: false,
    enablePinning: false,
    size: 32,
    minSize: 32,
    maxSize: 32,
  }
}

// ============================================================================
// HELPER: Expansion Column
// ============================================================================

export function getExpansionColumn<TData>(
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode
): ColumnDef<TData> {
  return {
    id: "expand",
    enableGrouping: false,
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 min-h-[20px] min-w-[20px] p-0 flex items-center justify-center"
          onClick={(e) => {
            e.stopPropagation()
            table.toggleAllRowsExpanded()
          }}
        >
          {table.getIsAllRowsExpanded() ? (
            <ChevronDown className="h-4 w-4 flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 flex-shrink-0" />
          )}
        </Button>
      </div>
    ),
    cell: ({ row }) => {
      if (!row.getCanExpand()) return null
      if (renderExpandedRow && renderExpandedRow(row) == null) return null
      return (
        <div className="flex items-center justify-center">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 min-h-[20px] min-w-[20px] p-0 flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation()
              row.toggleExpanded()
            }}
          >
            {row.getIsExpanded() ? (
              <ChevronDown className="h-4 w-4 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 flex-shrink-0" />
            )}
          </Button>
        </div>
      )
    },
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableHiding: false,
    enableColumnFilter: false,
    enablePinning: false,
  }
}

// ============================================================================
// HELPER: Export to CSV
// ============================================================================

export function exportToCSV<TData extends Record<string, unknown>>(
  data: TData[],
  columns: string[],
  filename: string = "export.csv",
  columnLabels?: Record<string, string>
) {
  if (data.length === 0) return

  // Get column headers — use display labels if provided, otherwise humanize the key
  const headers = columns.map(col =>
    escapeCSVValue(columnLabels?.[col] ?? humanizeColumnId(col))
  ).join(",")

  // Get rows
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const value = row[col]
        if (value == null) return ""
        return escapeCSVValue(String(value))
      })
      .join(",")
  )

  const csv = [headers, ...rows].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

// ============================================================================
// HELPER: Default Mobile Card
// ============================================================================

function DefaultMobileCard<TData>({
  row,
  onRowClick,
  titleColumnId,
}: {
  row: Row<TData>
  onRowClick?: (data: TData) => void
  titleColumnId?: string
}) {
  const cells = row.getVisibleCells()

  // Find the title cell
  const titleCell = titleColumnId
    ? cells.find(c => c.column.id === titleColumnId)
    : cells.find(c => c.column.id !== 'select' && c.column.id !== 'expand' && c.column.id !== 'actions')

  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4 shadow-sm space-y-3 transition-all active:scale-[0.98]",
        onRowClick && "cursor-pointer hover:border-primary/50"
      )}
      onClick={() => onRowClick?.(row.original)}
    >
      <div className="flex justify-between items-start border-b pb-2 mb-2">
        <div className="font-semibold text-base text-foreground">
          {titleCell ? flexRender(titleCell.column.columnDef.cell, titleCell.getContext()) : "Item Details"}
        </div>
        <div className="flex gap-2">
          {cells.find(c => c.column.id === 'select') && (
            <div onClick={(e) => e.stopPropagation()}>
              {flexRender(cells.find(c => c.column.id === 'select')!.column.columnDef.cell, cells.find(c => c.column.id === 'select')!.getContext())}
            </div>
          )}
          {cells.find(c => c.column.id === 'actions') && (
            <div onClick={(e) => e.stopPropagation()}>
              {flexRender(cells.find(c => c.column.id === 'actions')!.column.columnDef.cell, cells.find(c => c.column.id === 'actions')!.getContext())}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-y-3 gap-x-4">
        {cells.map((cell) => {
          // Skip select, expand, actions, and the title cell
          if (
            cell.column.id === 'select' ||
            cell.column.id === 'expand' ||
            cell.column.id === 'actions' ||
            cell.id === titleCell?.id
          ) return null

          const header = cell.column.columnDef.header
          const headerText = typeof header === 'string'
            ? header
            : (cell.column.columnDef as { headerText?: string }).headerText || cell.column.id

          // Don't show if header is explicitly empty or hidden
          if (!headerText || headerText === ' ') return null

          return (
            <div key={cell.id} className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                {headerText}
              </span>
              <div className="text-sm text-foreground truncate">
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

// Module-scope so the `groupableColumns` default keeps a stable identity. As an
// inline `= []` it was a fresh array per render, which busted the `finalColumns`
// memo below it and, through it, TanStack's memo on the whole column tree.
const NO_GROUPABLE_COLUMNS: string[] = []
const EMPTY_FILTER_CONFIG: Record<string, ColumnFilterConfig> = {}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchPlaceholder = "Search...",
  searchColumn,
  searchClassName,
  toolbarActions,
  enableColumnFilters = true,
  initialShowColumnFilters = false,
  columnFilterConfig = EMPTY_FILTER_CONFIG,
  showPagination = true,
  showToolbar = true,
  showToolbarSearch = true,
  pageSize = 10,
  pageSizeOptions = [10, 20, 30, 50, 100],
  enableDensity = true,
  defaultDensity = 'comfortable',
  enableFullScreen = false,
  enableCellWrapping = false,
  enableCellWrappingToggle = false,
  enableRowSelection = false,
  enableMultiRowSelection = true,
  enableColumnResizing = false,
  enableColumnPinning = true,
  enableRowExpansion = false,
  enableGrouping = false,
  groupableColumns = NO_GROUPABLE_COLUMNS,
  enableExport = false,
  enableStickyHeader = false,
  maxHeight,
  renderExpandedRow,
  getRowCanExpand,
  onRowClick,
  onRowSelectionChange,
  onFilteredRowCountChange,
  onExport,
  rowClassName,
  expandedRowClassName,
  headerClassName = "bg-muted/40 hover:bg-muted/40 [&_th]:h-11 [&_th]:px-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:text-muted-foreground",
  className,
  header,
  itemLabel = "items",
  getRowId,
  showPageSizeSelect = false,
  initialColumnPinning,
  initialSorting,
  exportFilename = "export.csv",
  exportColumns,
  exportVisibleOnly = false,
  isLoading = false,
  emptyStateEntityName,
  emptyStateTitle,
  emptyStateHeading,
  emptyStateDescription,
  emptyStateActionLabel,
  onEmptyStateAction,
  enableKeyboardNavigation = false,
  persistenceKey,
  appId,
  bulkActions = [],
  tableActions = [],
  enableDetailPanel = false,
  detailPanelPosition = 'right',
  detailPanelWidth = 500,
  renderDetailPanel,
  getDetailPanelTitle,
  getDetailPanelSubtitle,
  striped = false,
  manualPagination = false,
  manualSorting = false,
  manualFiltering = false,
  rowCount,
  pageCount,
  onPaginationChange: onPaginationChangeProp,
  onSortingChange: onSortingChangeProp,
  onColumnFiltersChange: onColumnFiltersChangeProp,
  onColumnVisibilityChange: onColumnVisibilityChangeProp,
  onColumnSizingChange: onColumnSizingChangeProp,
  onColumnOrderChange: onColumnOrderChangeProp,
  onColumnPinningChange: onColumnPinningChangeProp,
  onExpandedChange: onExpandedChangeProp,
  onGroupingChange: onGroupingChangeProp,
  onGlobalFilterChange: onGlobalFilterChangeProp,
  onDensityChange: onDensityChangeProp,
  onRowSelectionStateChange: onRowSelectionStateChangeProp,
  density: densityProp,
  state: stateProp,
  enableVirtualization = false,
  virtualItemHeight = 40,
  renderMobileItem,
  mobileView = 'table',
  mobileCardTitleColumn,
  // Pivot/Aggregation features
  enablePivot = false,
  pivotRowFields,
  pivotColumnField,
  aggregations = [],
  showTotalsRow = false,
  showSubtotals = false,
  totalsRowLabel = "Total",
  onAggregationsChange,
  showFilterIndicator = true,
  columnLabels,
}: DataTableProps<TData, TValue>) {
  const tableRef = React.useRef<HTMLDivElement>(null)
  const scrollContainerRef = React.useRef<HTMLDivElement>(null)
  const [focusedRowIndex, setFocusedRowIndex] = React.useState<number>(-1)

  // The visibility `meta.defaultHidden` implies. Applied during render rather
  // than persisted, so that it stays a *default* — see effectiveColumnVisibility.
  const defaultHiddenVisibility = React.useMemo(
    () => deriveDefaultHiddenVisibility(columns),
    [columns]
  )

  // Use the custom persistence hook
  const [tableState, updateTableState, resetTableState] = usePersistedComplexState(
    persistenceKey ? `table-${persistenceKey}` : undefined,
    {
      // Deliberately empty: only user preferences belong in storage. Defaults are
      // resolved during render so that changing a column def still takes effect.
      visibility: {} as VisibilityState,
      columnFilters: [] as ColumnFiltersState,
      sorting: initialSorting ?? [] as SortingState,
      globalFilter: "",
      columnPinning: initialColumnPinning ?? {} as ColumnPinningState,
      density: defaultDensity as 'compact' | 'comfortable' | 'spacious',
      expanded: {} as ExpandedState,
      sizing: {} as Record<string, number>,
      grouping: [] as GroupingState,
      pagination: { pageIndex: 0, pageSize },
      showColumnFilters: initialShowColumnFilters,
      columnOrder: [] as ColumnOrderState,
      cellWrapping: enableCellWrapping,
    },
    appId
  )

  // Destructure for easier access
  const {
    visibility: columnVisibility,
    columnFilters,
    sorting,
    globalFilter,
    columnPinning,
    density: internalDensity,
    expanded,
    sizing: columnSizing,
    grouping,
    pagination,
    showColumnFilters,
    columnOrder,
    cellWrapping,
  } = tableState

  // Effective density: controlled prop wins, otherwise fall back to persisted/default.
  const density = densityProp ?? internalDensity

  // Apply `meta.defaultHidden` during render, over whatever preferences are
  // stored. Resolving here rather than in an effect means a returning user never
  // sees a new column flash into view before it collapses away, and — because
  // nothing is written — a default stays a default: drop `defaultHidden` from a
  // column def in a later release and the column simply comes back.
  //
  // An id absent from the stored map means "no preference recorded" (TanStack
  // reads it as visible); an id present means the user chose, and their choice
  // wins. That distinction only survives while defaults are never persisted.
  const effectiveColumnVisibility = React.useMemo(
    () => ({ ...defaultHiddenVisibility, ...columnVisibility }),
    [columnVisibility, defaultHiddenVisibility]
  )

  // Helper setters that update the complex persisted state
  const setColumnVisibility = React.useCallback((value: React.SetStateAction<VisibilityState>) => {
    // Resolve updaters against the visibility the table actually rendered with,
    // so a toggle never resurrects a default-hidden column it didn't touch.
    const newValue = typeof value === 'function' ? value(effectiveColumnVisibility) : value

    // Store preferences only. A `meta.defaultHidden` column the user has not
    // touched is dropped back out, keeping it absent from storage: recording the
    // seeded `false` here would turn every unrelated toggle into a permanent
    // preference for columns the user never saw, let alone chose to hide.
    const preferences: VisibilityState = {}
    for (const [id, visible] of Object.entries(newValue)) {
      const untouchedDefault =
        visible === false &&
        defaultHiddenVisibility[id] === false &&
        !(id in columnVisibility)
      if (!untouchedDefault) preferences[id] = visible
    }
    updateTableState({ visibility: preferences })
  }, [effectiveColumnVisibility, columnVisibility, defaultHiddenVisibility, updateTableState])

  // Drop every recorded preference so the column defs' own defaults (including
  // meta.defaultHidden) apply again.
  const handleResetColumns = React.useCallback(
    () => setColumnVisibility({}),
    [setColumnVisibility]
  )

  const setColumnFilters = React.useCallback((value: React.SetStateAction<ColumnFiltersState>) => {
    const newValue = typeof value === 'function' ? value(columnFilters) : value
    updateTableState({ columnFilters: newValue })
  }, [columnFilters, updateTableState])

  const setSorting = React.useCallback((value: React.SetStateAction<SortingState>) => {
    const newValue = typeof value === 'function' ? value(sorting) : value
    updateTableState({ sorting: newValue })
  }, [sorting, updateTableState])

  const setGlobalFilter = React.useCallback((value: React.SetStateAction<string>) => {
    const newValue = typeof value === 'function' ? value(globalFilter) : value
    updateTableState({ globalFilter: newValue })
  }, [globalFilter, updateTableState])

  const setColumnPinning = React.useCallback((value: React.SetStateAction<ColumnPinningState>) => {
    const newValue = typeof value === 'function' ? value(columnPinning) : value
    updateTableState({ columnPinning: newValue })
  }, [columnPinning, updateTableState])

  const setDensity = React.useCallback((value: 'compact' | 'comfortable' | 'spacious') => {
    updateTableState({ density: value })
    onDensityChangeProp?.(value)
  }, [updateTableState, onDensityChangeProp])

  const setExpanded = React.useCallback((value: React.SetStateAction<ExpandedState>) => {
    const newValue = typeof value === 'function' ? value(expanded) : value
    updateTableState({ expanded: newValue })
  }, [expanded, updateTableState])

  const setColumnSizing = React.useCallback((value: React.SetStateAction<Record<string, number>>) => {
    const newValue = typeof value === 'function' ? value(columnSizing) : value
    updateTableState({ sizing: newValue })
  }, [columnSizing, updateTableState])

  const setGrouping = React.useCallback((value: React.SetStateAction<GroupingState>) => {
    const newValue = typeof value === 'function' ? value(grouping) : value
    updateTableState({ grouping: newValue })
  }, [grouping, updateTableState])

  const setPagination = React.useCallback((value: React.SetStateAction<PaginationState>) => {
    const newValue = typeof value === 'function' ? value(pagination) : value
    updateTableState({ pagination: newValue })
  }, [pagination, updateTableState])

  const setShowColumnFilters = React.useCallback((value: boolean) => {
    updateTableState({ showColumnFilters: value })
  }, [updateTableState])

  const setColumnOrder = React.useCallback((value: React.SetStateAction<ColumnOrderState>) => {
    const newValue = typeof value === 'function' ? value(columnOrder) : value
    updateTableState({ columnOrder: newValue })
  }, [columnOrder, updateTableState])

  const setCellWrapping = React.useCallback((value: boolean) => {
    updateTableState({ cellWrapping: value })
  }, [updateTableState])

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [isFullScreen, setIsFullScreen] = React.useState(false)

  // Detail panel state
  const [detailPanelData, setDetailPanelData] = React.useState<TData | null>(null)
  const [isDetailPanelOpen, setIsDetailPanelOpen] = React.useState(false)

  const handleResetView = React.useCallback(() => {
    resetTableState()
    setRowSelection({})
  }, [resetTableState])

  // Build final columns array based on enabled features
  const finalColumns = React.useMemo(() => {
    const cols: ColumnDef<TData, TValue>[] = []

    if (enableRowSelection) {
      cols.push(getSelectionColumn<TData>() as ColumnDef<TData, TValue>)
    }

    if (enableRowExpansion && renderExpandedRow) {
      cols.push(getExpansionColumn<TData>(renderExpandedRow) as ColumnDef<TData, TValue>)
    }

    const allowGrouping = (columnId?: string) => {
      if (!enableGrouping) return false
      if (!columnId) return false
      if (groupableColumns.length === 0) return true
      return groupableColumns.includes(columnId)
    }

    const mappedUserColumns = columns.map((col) => {
      const columnId = getColumnDefId(col)
      const enable = col.enableGrouping ?? allowGrouping(columnId)
      return {
        ...col,
        enableGrouping: enable,
      } as ColumnDef<TData, TValue>
    })

    cols.push(...mappedUserColumns)

    return cols
  }, [columns, enableRowSelection, enableRowExpansion, renderExpandedRow, enableGrouping, groupableColumns])

  // Reconcile persisted table state with current column definitions.
  // If columns were added/removed since state was saved, the persisted columnOrder
  // and visibility can hide new columns or reference stale ones.
  React.useEffect(() => {
    if (!persistenceKey) return
    // Must agree with the ids TanStack actually assigns, or the sweep below reads
    // a real preference as stale and deletes it.
    const currentIds = collectColumnDefIds(finalColumns)
    if (currentIds.length === 0) return

    const updates: Partial<typeof tableState> = {}

    // Fix columnOrder: if persisted order exists but doesn't match current columns, reconcile
    if (columnOrder.length > 0) {
      const orderSet = new Set(columnOrder)
      const currentSet = new Set(currentIds)
      const missingFromOrder = currentIds.filter((id) => !orderSet.has(id))
      const staleInOrder = columnOrder.filter((id) => !currentSet.has(id))

      if (missingFromOrder.length > 0 || staleInOrder.length > 0) {
        // Remove stale columns, append new ones at the end
        const cleaned = columnOrder.filter((id) => currentSet.has(id))
        updates.columnOrder = [...cleaned, ...missingFromOrder]
      }
    }

    // Fix visibility: remove stale entries for columns that no longer exist
    if (Object.keys(columnVisibility).length > 0) {
      const currentSet = new Set(currentIds)
      const staleKeys = Object.keys(columnVisibility).filter((id) => !currentSet.has(id))
      if (staleKeys.length > 0) {
        const cleaned = { ...columnVisibility }
        for (const key of staleKeys) delete cleaned[key]
        updates.visibility = cleaned
      }
    }

    if (Object.keys(updates).length > 0) {
      updateTableState(updates)
    }
  // Only run when column definitions change, not on every state update
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalColumns, persistenceKey])

  // Create table instance
  const table = useReactTable({
    data,
    columns: finalColumns,
    state: {
      sorting: stateProp?.sorting ?? sorting,
      columnVisibility: stateProp?.columnVisibility ?? effectiveColumnVisibility,
      rowSelection: stateProp?.rowSelection ?? rowSelection,
      columnFilters: stateProp?.columnFilters ?? columnFilters,
      globalFilter: stateProp?.globalFilter ?? globalFilter,
      columnPinning: stateProp?.columnPinning ?? columnPinning,
      expanded: stateProp?.expanded ?? expanded,
      columnSizing: stateProp?.columnSizing ?? columnSizing,
      grouping: stateProp?.grouping ?? grouping,
      pagination: stateProp?.pagination ?? pagination,
      columnOrder: stateProp?.columnOrder ?? columnOrder,
    },
    enableRowSelection: enableRowSelection ? enableMultiRowSelection ? true : () => true : false,
    enableMultiRowSelection,
    getRowId,
    enableColumnResizing,
    columnResizeMode: "onChange",
    enableGlobalFilter: true,
    enableColumnPinning,
    enableGrouping,
    onRowSelectionChange: (updater) => {
      setRowSelection(updater)
      onRowSelectionStateChangeProp?.(updater)
    },
    onSortingChange: (updater) => {
      setSorting(updater)
      onSortingChangeProp?.(updater)
    },
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater)
      onColumnFiltersChangeProp?.(updater)
    },
    onColumnVisibilityChange: (updater) => {
      setColumnVisibility(updater)
      onColumnVisibilityChangeProp?.(updater)
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater)
      onGlobalFilterChangeProp?.(updater)
    },
    onColumnPinningChange: (updater) => {
      setColumnPinning(updater)
      onColumnPinningChangeProp?.(updater)
    },
    onExpandedChange: (updater) => {
      setExpanded(updater)
      onExpandedChangeProp?.(updater)
    },
    onColumnSizingChange: (updater) => {
      setColumnSizing(updater)
      onColumnSizingChangeProp?.(updater)
    },
    onGroupingChange: (updater) => {
      setGrouping(updater)
      onGroupingChangeProp?.(updater)
    },
    onPaginationChange: (updater) => {
      setPagination(updater)
      onPaginationChangeProp?.(updater)
    },
    onColumnOrderChange: (updater) => {
      setColumnOrder(updater)
      onColumnOrderChangeProp?.(updater)
    },
    getRowCanExpand: getRowCanExpand || (() => !!renderExpandedRow),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getExpandedRowModel: getExpandedRowModel(),
    getGroupedRowModel: enableGrouping ? getGroupedRowModel() : undefined,
    globalFilterFn: "includesString",
    manualPagination,
    manualSorting,
    manualFiltering,
    pageCount,
    rowCount,
  })

  const { rows } = table.getRowModel()
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => virtualItemHeight,
    overscan: 10,
  })

  // Handle row selection change callback
  React.useEffect(() => {
    if (onRowSelectionChange) {
      const selectedRows = table
        .getFilteredSelectedRowModel()
        .rows.map((row) => row.original)
      onRowSelectionChange(selectedRows)
    }
  }, [rowSelection, onRowSelectionChange, table])

  // Report filtered row count changes
  React.useEffect(() => {
    if (onFilteredRowCountChange) {
      const filteredCount = table.getFilteredRowModel().rows.length
      const totalCount = data.length
      onFilteredRowCountChange(filteredCount, totalCount)
    }
  }, [table.getFilteredRowModel().rows.length, data.length, onFilteredRowCountChange])

  // Ensure select and expansion columns are always pinned left
  React.useEffect(() => {
    setColumnPinning((prev) => {
      const leftColumns = prev.left || []
      let newLeft = [...leftColumns]

      // Ensure 'select' is first if row selection is enabled
      if (enableRowSelection) {
        if (!newLeft.includes('select')) {
          newLeft.unshift('select')
        } else if (newLeft[0] !== 'select') {
          // Move 'select' to the front
          newLeft = newLeft.filter(col => col !== 'select')
          newLeft.unshift('select')
        }
      }

      // Ensure 'expand' is second (after 'select') if row expansion is enabled
      if (enableRowExpansion && renderExpandedRow) {
        const selectIndex = newLeft.indexOf('select')
        const expandIndex = newLeft.indexOf('expand')

        if (expandIndex === -1) {
          // Add 'expand' after 'select' if it exists, otherwise at the start
          if (selectIndex >= 0) {
            newLeft.splice(selectIndex + 1, 0, 'expand')
          } else {
            newLeft.unshift('expand')
          }
        } else if (selectIndex >= 0 && expandIndex !== selectIndex + 1) {
          // Move 'expand' to be right after 'select'
          newLeft = newLeft.filter(col => col !== 'expand')
          newLeft.splice(selectIndex + 1, 0, 'expand')
        }
      }

      // Only update if there's a change
      if (JSON.stringify(newLeft) !== JSON.stringify(leftColumns)) {
        return { ...prev, left: newLeft }
      }
      return prev
    })
  }, [enableRowSelection, enableRowExpansion, renderExpandedRow])

  // Export handler
  const handleExport = () => {
    const exportRows = table.getFilteredRowModel().rows

    if (onExport) {
      onExport(exportRows.map((row) => row.original) as TData[])
    } else {
      // Default CSV export. Historically this ignores visibility and emits every
      // accessor column; `exportVisibleOnly` opts into matching what's on screen.
      // A column is exportable if the table can read a value for it — either an
      // `accessorKey` or an `accessorFn` paired with an explicit `id`.
      // Ids are resolved once here; every step below is keyed by them.
      const exportableCols = columns
        .filter((col) => ('accessorKey' in col && col.accessorKey) || ('accessorFn' in col && col.id))
        .map((col) => ({ col, id: getColumnDefId(col) }))
      const cols =
        exportColumns ||
        exportableCols
          .filter(({ id }) => !exportVisibleOnly || table.getColumn(id)?.getIsVisible() === true)
          .map(({ id }) => id)

      // Nothing to write — every column hidden, or an empty `exportColumns`.
      // Emitting the file anyway downloads blank lines, which reads as a corrupt
      // export rather than as "you hid everything".
      if (cols.length === 0) return

      // A name the row itself carries is left alone. `exportColumns` predates
      // column ids and consumers pass field names — reading those as ids would
      // hand back a different column's value and header wherever a def happens
      // to carry the same id, and log a `getColumn` miss for every field that is
      // not a column at all.
      const firstRow = exportRows[0]?.original as Record<string, unknown> | undefined
      const isRowKey = (id: string) =>
        exportColumns !== undefined &&
        firstRow !== undefined &&
        Object.prototype.hasOwnProperty.call(firstRow, id)

      // Header labels. `meta.label` wins; failing that, a column carrying both an
      // explicit `id` and an `accessorKey` keeps the header its `accessorKey`
      // produced, so adding an `id` to a column def never renames a CSV column.
      const labelMap: Record<string, string> = {}
      for (const { col, id } of exportableCols) {
        const label = (col.meta as DataTableColumnMeta | undefined)?.label
        const accessorKey = (col as { accessorKey?: string }).accessorKey
        if (label) labelMap[id] = label
        else if (accessorKey && accessorKey !== id && !isRowKey(id))
          labelMap[id] = humanizeColumnId(accessorKey)
      }

      // `exportToCSV` reads each column id straight off the row object, which only
      // works for flat `accessorKey` columns. Resolve anything with an accessor
      // through the table first so an `accessorFn` column (nested reads, derived
      // values) exports the value it displays rather than an empty cell.
      // Resolved once here rather than per row: `getColumn` logs on every miss.
      // Nothing to resolve is the common case; cloning every row for it is waste.
      const resolvableCols = cols.filter(
        (id) => !isRowKey(id) && table.getColumn(id)?.accessorFn
      )
      const exportData: Record<string, unknown>[] =
        resolvableCols.length === 0
          ? exportRows.map((row) => row.original as Record<string, unknown>)
          : exportRows.map((row) => {
              const record = { ...(row.original as Record<string, unknown>) }
              for (const id of resolvableCols) {
                const value = row.getValue(id)
                // A column whose accessor returns a plain object feeds a custom cell
                // renderer, not a spreadsheet. Blank beats "[object Object]" in every
                // row. Dates, arrays and the like stringify usefully and are kept.
                // `null` is not caught here — it stringifies to "null", not "[object
                // Object]" — and reaches exportToCSV, which writes it as an empty cell.
                const printable = typeof value !== 'object' || String(value) !== '[object Object]'
                record[id] = printable ? value : ''
              }
              return record
            })

      exportToCSV(exportData, cols, exportFilename, labelMap)
    }
  }

  // Calculate aggregation totals for the pivot table
  const calculatedTotals = React.useMemo(() => {
    if (!showTotalsRow || aggregations.length === 0) return null

    const visibleData = table.getFilteredRowModel().rows.map(row => row.original)
    const results: Record<string, { value: number; formattedValue: string }> = {}

    for (const agg of aggregations) {
      const columnId = agg.columnId
      const values = extractNumericValues(visibleData, columnId)
      const fn = aggregationFunctions[agg.aggregationFn]
      const value = fn(values)
      const formattedValue = formatAggregationValue(value, agg.aggregationFn, agg.formatOptions)

      // Use a unique key combining column and function for cases where same column has multiple aggregations
      const key = `${columnId}_${agg.aggregationFn}`
      results[key] = { value, formattedValue }

      // Also store by just columnId for simpler lookups (last one wins if multiple)
      results[columnId] = { value, formattedValue }
    }

    return results
  }, [showTotalsRow, aggregations, table.getFilteredRowModel().rows])

  // Keyboard navigation
  React.useEffect(() => {
    if (!enableKeyboardNavigation) return

    const handleKeyDown = (e: KeyboardEvent) => {
      const rows = table.getRowModel().rows
      if (rows.length === 0) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setFocusedRowIndex((prev) => Math.min(prev + 1, rows.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setFocusedRowIndex((prev) => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter' && focusedRowIndex >= 0 && onRowClick) {
        e.preventDefault()
        const row = rows[focusedRowIndex]
        if (row) onRowClick(row.original)
      } else if (e.key === ' ' && focusedRowIndex >= 0 && enableRowSelection) {
        e.preventDefault()
        const row = rows[focusedRowIndex]
        if (row) row.toggleSelected()
      }
    }

    const tableEl = tableRef.current
    if (tableEl) {
      tableEl.addEventListener('keydown', handleKeyDown)
      return () => tableEl.removeEventListener('keydown', handleKeyDown)
    }
  }, [enableKeyboardNavigation, focusedRowIndex, table, onRowClick, enableRowSelection])

  // Handle ESC key to exit full-screen
  React.useEffect(() => {
    if (!isFullScreen) return

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullScreen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isFullScreen])

  // Detail panel handlers
  const handleOpenDetailPanel = React.useCallback((rowData: TData) => {
    setDetailPanelData(rowData)
    setIsDetailPanelOpen(true)
  }, [])

  const handleCloseDetailPanel = React.useCallback(() => {
    setIsDetailPanelOpen(false)
    setDetailPanelData(null)
  }, [])

  const handleDetailPanelNext = React.useCallback(() => {
    if (!detailPanelData) return
    const rows = table.getRowModel().rows
    const currentIndex = rows.findIndex(r => r.original === detailPanelData)
    if (currentIndex < rows.length - 1) {
      setDetailPanelData(rows[currentIndex + 1].original)
    }
  }, [detailPanelData, table])

  const handleDetailPanelPrevious = React.useCallback(() => {
    if (!detailPanelData) return
    const rows = table.getRowModel().rows
    const currentIndex = rows.findIndex(r => r.original === detailPanelData)
    if (currentIndex > 0) {
      setDetailPanelData(rows[currentIndex - 1].original)
    }
  }, [detailPanelData, table])

  const detailPanelCurrentIndex = React.useMemo(() => {
    if (!detailPanelData) return -1
    return table.getRowModel().rows.findIndex(r => r.original === detailPanelData)
  }, [detailPanelData, table])

  // Get pinned columns
  const leftPinnedColumns = table.getLeftLeafColumns()
  // const rightPinnedColumns = table.getRightLeafColumns()

  // Calculate sticky left positions for pinned columns
  const getLeftPinOffset = (index: number) => {
    return leftPinnedColumns
      .slice(0, index)
      .reduce((acc, col) => acc + (col.getSize() || 0), 0)
  }

  // Mobile-responsive classes for pinned columns: disable sticky positioning on small screens
  const getPinnedColumnClasses = (isPinned: string | false, isLastLeftPinned: boolean) => [
    isPinned && "max-md:!static",
    isLastLeftPinned && "border-r border-r-border/20 max-md:border-none",
    isPinned === "right" && "border-l border-l-border/20 max-md:border-none",
  ]

  // Show loading skeleton
  if (isLoading) {
    return (
      <div className={cn("flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden", className)}>
        {header && <div className="px-4 pt-4 pb-3">{header}</div>}
        {showToolbar && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <Skeleton className={cn("h-8 w-[250px]", searchClassName)} />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
          </div>
        )}
        <div className="border-t border-border">
          <DataTableSkeleton
            columns={columns.length}
            rows={pageSize}
            showCheckbox={enableRowSelection}
          />
        </div>
      </div>
    )
  }

  const noDataEmptyState = (
    <NoDataEmptyState
      entityName={emptyStateEntityName || emptyStateTitle || "items"}
      title={emptyStateHeading}
      description={emptyStateDescription}
      actionLabel={emptyStateActionLabel}
      onAdd={onEmptyStateAction}
    />
  )

  return (
    <DataTableProvider value={{
      table,
      enableDensity,
      density,
      onDensityChange: setDensity,
      persistenceKey,
      appId,
      handleResetView,
      showColumnFilters,
      setShowColumnFilters,
      isFullScreen,
      setIsFullScreen,
      isLoading,
      enableRowSelection,
      enableExport,
      handleExport,
      searchPlaceholder,
      searchColumn,
      globalFilter: stateProp?.globalFilter ?? globalFilter,
      setGlobalFilter: (value: string) => {
        setGlobalFilter(value)
        table.setGlobalFilter(value)
      },
      toolbarActions,
      columnFilterConfig,
      columnLabels,
    }}>
      <div
        ref={tableRef}
        className={cn(
          "flex flex-col min-w-0 w-full rounded-xl border border-border bg-card shadow-sm overflow-hidden",
          isFullScreen
            ? "fixed inset-0 z-50 bg-background shadow-2xl border p-4"
            : className,
          enableVirtualization && "h-full min-h-[400px]" // Ensure height for virtualization
        )}
        tabIndex={enableKeyboardNavigation ? 0 : undefined}
        data-density-aware
        data-density={density}
      >
        {header && <div className="px-4 pt-4 pb-3">{header}</div>}

        {/* Toolbar */}
        {showToolbar && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <DataTableToolbar
              table={table}
              searchPlaceholder={searchPlaceholder}
              searchColumn={searchColumn}
              searchClassName={searchClassName}
              globalFilter={stateProp?.globalFilter ?? globalFilter}
              setGlobalFilter={setGlobalFilter}
              showSearch={showToolbarSearch}
            >
              {showFilterIndicator && (
                <DataTableFilterIndicator />
              )}
              {toolbarActions}
            </DataTableToolbar>

            <div className="flex items-center gap-1">
              <TooltipProvider delay={300}>
                {/* Column filter toggle */}
                {enableColumnFilters && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant={showColumnFilters ? "secondary" : "ghost"}
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setShowColumnFilters(!showColumnFilters)}
                        />
                      }
                    >
                      <ListFilter className={cn("h-4 w-4", showColumnFilters && "text-primary")} />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{showColumnFilters ? "Hide column filters" : "Show column filters"}</p>
                    </TooltipContent>
                  </Tooltip>
                )}

                {/* Column visibility toggle */}
                <DataTableViewOptions
                  table={table}
                  density={enableDensity ? density : undefined}
                  onDensityChange={enableDensity ? setDensity : undefined}
                  // Withheld from a controlled table, whose visibility this
                  // component does not own.
                  onResetColumns={stateProp?.columnVisibility ? undefined : handleResetColumns}
                />

                {/* Actions dropdown */}
                {(enableExport || tableActions.length > 0 || persistenceKey || enableCellWrappingToggle) && (
                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                aria-label="Actions"
                              />
                            }
                          />
                        }
                      >
                        <MoreVertical className="h-4 w-4" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Actions</p>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="end" className="w-56">
                      {/* `DropdownMenuGroup` is load-bearing, not tidiness: `DropdownMenuLabel` is
                          Base UI's `Menu.GroupLabel`, which throws "MenuGroupContext is missing"
                          outside a group. */}
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      </DropdownMenuGroup>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleResetView}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Reset View
                      </DropdownMenuItem>
                      {enableCellWrappingToggle && (
                        <DropdownMenuItem closeOnClick={false}>
                          <WrapText className="mr-2 h-4 w-4 text-muted-foreground" />
                          <span className="flex-1">Word Wrap</span>
                          <Switch
                            checked={cellWrapping}
                            onCheckedChange={setCellWrapping}
                          />
                        </DropdownMenuItem>
                      )}
                      {(enableExport || tableActions.length > 0) && <DropdownMenuSeparator />}
                      {enableExport && (
                        <DropdownMenuItem onClick={handleExport}>
                          <Download className="mr-2 h-4 w-4" />
                          Export to CSV
                        </DropdownMenuItem>
                      )}
                      {enableExport && tableActions.length > 0 && <DropdownMenuSeparator />}
                      {tableActions.map((action) => (
                        <DropdownMenuItem
                          key={action.id}
                          onClick={action.onClick}
                          disabled={action.disabled}
                          className={cn(action.variant === 'destructive' && "text-destructive focus:text-destructive")}
                        >
                          {action.icon && <span className="mr-2">{action.icon}</span>}
                          {action.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}

                {/* Full-screen toggle */}
                {enableFullScreen && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setIsFullScreen(!isFullScreen)}
                        />
                      }
                    >
                      {isFullScreen ? (
                        <Minimize className="h-4 w-4" />
                      ) : (
                        <Maximize className="h-4 w-4" />
                      )}
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isFullScreen ? 'Exit full-screen' : 'Full-screen'}</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </TooltipProvider>
            </div>
          </div>
        )}

        {/* Table Container */}
        {!(mobileView === 'card' || renderMobileItem) && data.length > 0 && (
          <div className="md:hidden flex items-center justify-center text-xs text-muted-foreground pb-1 px-1 !mt-0">
            <ArrowLeftRight className="h-3 w-3 mr-1.5 shrink-0 opacity-70" />
            <span className="font-medium tracking-tight">Swipe horizontally to view all columns</span>
          </div>
        )}
        <div
          ref={scrollContainerRef}
          data-testid="desktop-table-container"
          className={cn(
            "border-t border-border",
            // If we have a mobile view mode or render function, hide the table on small screens
            (mobileView === 'card' || renderMobileItem) ? "hidden md:block" : "",
            enableVirtualization ? "overflow-auto flex-1 relative h-[400px]" : "overflow-x-auto",
            isFullScreen && "flex-1 overflow-auto h-full",
            maxHeight && "overflow-auto"
          )}
          style={maxHeight ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } : undefined}
        >
          <table
            data-cell-wrapping={cellWrapping ? "true" : undefined}
            className={cn(
              "w-full caption-bottom text-sm",
              enableColumnResizing && "table-fixed",
              cellWrapping && [
                "[&_td_*]:!whitespace-normal",
                "[&_td_*]:!break-words",
                "[&_th_*]:!whitespace-normal",
                "[&_th_*]:!break-words",
              ].join(' '),
              enableDensity && density === 'compact' && [
                '[&_td]:!h-7',
                '[&_td]:!max-h-7',
                '[&_td]:!px-1',
                '[&_td]:!py-0.5',
                '[&_td]:!text-xs',
                '[&_td]:!leading-[1.2]',
                '[&_th]:!h-7',
                '[&_th]:!max-h-7',
                '[&_th]:!px-1',
                '[&_th]:!py-0.5',
                '[&_th]:!text-xs',
                '[&_th]:!leading-[1.2]',
                // Expand buttons
                '[&_td_button:not([role="checkbox"])]:!h-6',
                '[&_td_button:not([role="checkbox"])]:!w-6',
                '[&_td_button:not([role="checkbox"])_svg]:!h-4',
                '[&_td_button:not([role="checkbox"])_svg]:!w-4',
                // Checkboxes
                '[&_button[role="checkbox"]]:!h-4',
                '[&_button[role="checkbox"]]:!w-4',
                '[&_button[role="checkbox"]]:!min-w-[16px]',
                '[&_button[role="checkbox"]_svg]:!h-3',
                '[&_button[role="checkbox"]_svg]:!w-3',
              ].join(' '),
              enableDensity && density === 'comfortable' && [
                '[&_td]:!p-2',
                '[&_td]:!text-sm',
                '[&_td]:!h-10',
                '[&_th]:!py-2',
                '[&_th]:!px-4',
                '[&_th]:!text-sm',
                '[&_th]:!h-10',
              ].join(' '),
              enableDensity && density === 'spacious' && [
                '[&_td]:!p-4',
                '[&_td]:!text-base',
                '[&_td]:!h-12',
                '[&_th]:!py-3',
                '[&_th]:!px-4',
                '[&_th]:!text-base',
                '[&_th]:!h-14',
              ].join(' ')
            )}
          >
            <TableHeader className={cn((enableStickyHeader || maxHeight) && "sticky top-0 z-10 bg-background")}>
              {table.getHeaderGroups().map((headerGroup) => (
                <React.Fragment key={headerGroup.id}>
                  {/* Header Row */}
                  <TableRow
                    className={headerClassName}
                    style={{
                      ...(enableDensity && density === 'compact' && {
                        height: '28px',
                        maxHeight: '28px',
                      }),
                      ...(enableDensity && density === 'comfortable' && {
                        height: '36px',
                      }),
                      ...(enableDensity && density === 'spacious' && {
                        height: '48px',
                      }),
                    }}
                  >
                    {headerGroup.headers.map((header, index) => {
                      const isPinned = header.column.getIsPinned()
                      const isLastLeftPinned =
                        isPinned === "left" &&
                        index === leftPinnedColumns.length - 1

                      return (
                        <TableHead
                          key={header.id}
                          colSpan={header.colSpan}
                          style={{
                            width: enableColumnResizing ? header.getSize() : undefined,
                            minWidth: enableColumnResizing ? (header.column.columnDef.minSize ?? 40) : undefined,
                            position: isPinned ? "sticky" : "relative",
                            left: isPinned === "left" ? getLeftPinOffset(index) : undefined,
                            right: isPinned === "right" ? 0 : undefined,
                            zIndex: isPinned === "right" ? 2 : isPinned === "left" ? 1 : undefined,
                            ...(enableDensity && density === 'compact' && {
                              [cellWrapping ? 'minHeight' : 'height']: '28px',
                              ...(!cellWrapping && { maxHeight: '28px' }),
                              padding: '0 8px',
                              fontSize: '0.75rem',
                              lineHeight: '1.3',
                            }),
                            ...(enableDensity && density === 'comfortable' && {
                              [cellWrapping ? 'minHeight' : 'height']: '36px',
                              padding: '0.5rem 1rem',
                              fontSize: '0.875rem',
                            }),
                            ...(enableDensity && density === 'spacious' && {
                              [cellWrapping ? 'minHeight' : 'height']: '56px',
                              padding: '0.75rem 1rem',
                              fontSize: '1rem',
                            }),
                          }}
                          className={cn(
                            "bg-background",
                            ...getPinnedColumnClasses(isPinned, isLastLeftPinned),
                            cellWrapping ? "whitespace-normal break-words" : "truncate",
                            enableColumnResizing && "relative",
                            enableDensity && density === 'compact' && [
                              '[&_button]:!h-6 [&_button]:!text-xs [&_button]:!py-0 [&_button]:!min-h-0',
                              '[&_svg]:!h-3 [&_svg]:!w-3',
                              '[&_*]:!text-xs',
                            ].join(' ')
                          )}
                        >
                          {header.isPlaceholder ? null : (
                            <div
                              className={cn(
                                "flex items-center",
                                header.column.id === 'select' && "justify-center",
                                enableDensity && density === 'compact' && !cellWrapping && "h-[28px] overflow-hidden",
                                cellWrapping && "whitespace-normal break-words"
                              )}
                              style={{
                                ...(enableDensity && density === 'compact' && {
                                  [cellWrapping ? 'minHeight' : 'maxHeight']: '28px',
                                }),
                              }}
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                            </div>
                          )}
                          {/* Column Resize Handle - skip for select/expand columns */}
                          {enableColumnResizing &&
                            header.column.getCanResize() &&
                            header.column.id !== 'select' &&
                            header.column.id !== 'expand' && (
                              <div
                                onMouseDown={header.getResizeHandler()}
                                onTouchStart={header.getResizeHandler()}
                                className={cn(
                                  // Larger handle, centered on the column edge, to reliably show resize cursor
                                  "absolute top-0 right-0 h-full w-8 md:w-4 translate-x-1/2 select-none touch-none z-20",
                                  "flex items-center justify-center group"
                                )}
                                style={{ cursor: "col-resize" }}
                                role="separator"
                                aria-label="Resize column"
                              >
                                <div className={cn(
                                  "h-1/2 w-px bg-border group-hover:bg-primary/70 group-hover:w-0.5",
                                  header.column.getIsResizing() && "bg-primary w-0.5"
                                )} />
                              </div>
                            )}
                        </TableHead>
                      )
                    })}
                  </TableRow>

                  {/* Column Filter Row */}
                  {enableColumnFilters && showColumnFilters && (
                    <TableRow
                      className="bg-muted/30"
                      style={{
                        ...(enableDensity && density === 'compact' && {
                          [cellWrapping ? 'minHeight' : 'height']: '28px',
                          ...(!cellWrapping && { maxHeight: '28px' }),
                        }),
                        ...(enableDensity && density === 'comfortable' && {
                          [cellWrapping ? 'minHeight' : 'height']: '36px',
                        }),
                        ...(enableDensity && density === 'spacious' && {
                          [cellWrapping ? 'minHeight' : 'height']: '48px',
                        }),
                      }}
                    >
                      {headerGroup.headers.map((header, index) => {
                        const isPinned = header.column.getIsPinned()
                        const isLastLeftPinned =
                          isPinned === "left" &&
                          index === leftPinnedColumns.length - 1
                        const config = columnFilterConfig[header.column.id]
                        const canFilter = header.column.getCanFilter() &&
                          header.column.id !== "select" &&
                          header.column.id !== "expand" &&
                          header.column.id !== "actions"

                        return (
                          <TableHead
                            key={`filter-${header.id}`}
                            className={cn(
                              "bg-muted/30",
                              ...getPinnedColumnClasses(isPinned, isLastLeftPinned),
                              cellWrapping ? "whitespace-normal break-words" : "truncate",
                              enableDensity && density === 'compact' && [
                                '[&_input]:!h-7 [&_input]:!text-xs [&_input]:!py-0',
                                '[&_button]:!h-7 [&_button]:!min-w-0 [&_button]:!text-xs [&_button]:!px-2',
                                '[&_[role="combobox"]]:!h-7 [&_[role="combobox"]]:!text-xs',
                                '[&_svg]:!h-3 [&_svg]:!w-3',
                              ].join(' ')
                            )}
                            style={{
                              position: isPinned ? "sticky" : undefined,
                              left: isPinned === "left" ? getLeftPinOffset(index) : undefined,
                              right: isPinned === "right" ? 0 : undefined,
                              zIndex: isPinned === "right" ? 2 : isPinned === "left" ? 1 : undefined,
                              ...(enableDensity && density === 'compact' && {
                                [cellWrapping ? 'minHeight' : 'height']: '28px',
                                ...(!cellWrapping && { maxHeight: '28px' }),
                                padding: '0 8px',
                              }),
                              ...(enableDensity && density === 'comfortable' && {
                                [cellWrapping ? 'minHeight' : 'height']: '36px',
                                padding: '0.5rem 1rem',
                              }),
                              ...(enableDensity && density === 'spacious' && {
                                [cellWrapping ? 'minHeight' : 'height']: '56px',
                                padding: '0.75rem 1rem',
                              }),
                            }}
                          >
                            {canFilter && (
                              <DataTableColumnFilter
                                column={header.column}
                                filterType={config?.type}
                                filterOptions={config?.options}
                                placeholder={config?.placeholder}
                                showCounts={config?.showCounts}
                              />
                            )}
                          </TableHead>
                        )
                      })}
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableHeader>
            <TableBody>
              {rows?.length ? (
                enableVirtualization ? (
                  <>
                    <tr style={{ height: `${rowVirtualizer.getVirtualItems()[0]?.start ?? 0}px` }} />
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                      const row = rows[virtualRow.index]
                      const isGrouped = row.getIsGrouped()
                      const subRowCount = row.subRows?.length || 0
                      const groupingValue = row.groupingValue

                      return (
                        <TableRow
                          key={row.id}
                          data-state={row.getIsSelected() && "selected"}
                          style={{
                            [cellWrapping ? 'minHeight' : 'height']: `${virtualRow.size}px`,
                          }}
                          onClick={() => {
                            if (isGrouped) return
                            if (enableDetailPanel && renderDetailPanel) {
                              handleOpenDetailPanel(row.original)
                            } else {
                              onRowClick?.(row.original)
                            }
                          }}
                          className={cn(
                            !isGrouped && (onRowClick || (enableDetailPanel && renderDetailPanel)) && "cursor-pointer",
                            !isGrouped && rowClassName?.(row.original),
                            enableKeyboardNavigation && focusedRowIndex === virtualRow.index && "ring-2 ring-primary ring-inset",
                            isGrouped && "bg-muted/50 font-medium",
                            striped && virtualRow.index % 2 === 1 && "bg-muted/80 hover:bg-muted/90"
                          )}
                        >
                          {row.getVisibleCells().map((cell, index) => {
                            const isPinned = cell.column.getIsPinned()
                            const isLastLeftPinned =
                              isPinned === "left" &&
                              index === leftPinnedColumns.length - 1

                            if (isGrouped) {
                              if (cell.getIsGrouped()) {
                                return (
                                  <TableCell
                                    key={cell.id}
                                    colSpan={row.getVisibleCells().length}
                                    className="py-2"
                                  >
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        row.toggleExpanded()
                                      }}
                                      className="flex items-center gap-2 hover:text-primary"
                                    >
                                      {row.getIsExpanded() ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4" />
                                      )}
                                      <span className="font-medium">
                                        {String(groupingValue) || "(empty)"}
                                      </span>
                                      <Badge variant="secondary" className="ml-2">
                                        {subRowCount} {subRowCount === 1 ? 'item' : 'items'}
                                      </Badge>
                                    </button>
                                  </TableCell>
                                )
                              }
                              return null
                            }

                            return (
                              <TableCell
                                key={cell.id}
                                style={{
                                  width: enableColumnResizing ? cell.column.getSize() : undefined,
                                  minWidth: enableColumnResizing ? (cell.column.columnDef.minSize ?? 40) : undefined,
                                  position: isPinned ? "sticky" : undefined,
                                  left: isPinned === "left" ? getLeftPinOffset(index) : undefined,
                                  right: isPinned === "right" ? 0 : undefined,
                                  zIndex: isPinned === "right" ? 2 : isPinned === "left" ? 1 : undefined,
                                  ...(enableDensity && density === 'compact' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '28px',
                                    ...(!cellWrapping && { maxHeight: '28px' }),
                                    padding: '0',
                                    fontSize: '0.75rem',
                                    lineHeight: '1.3',
                                  }),
                                  ...(enableDensity && density === 'comfortable' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '36px',
                                    padding: '0.5rem',
                                    fontSize: '0.875rem',
                                  }),
                                  ...(enableDensity && density === 'spacious' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '48px',
                                    padding: '1rem',
                                    fontSize: '1rem',
                                  }),
                                }}
                                className={cn(
                                  isPinned && "bg-background",
                                  ...getPinnedColumnClasses(isPinned, isLastLeftPinned),
                                  cellWrapping ? "whitespace-normal break-words" : "truncate"
                                )}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </TableCell>
                            )
                          })}
                        </TableRow>
                      )
                    })}
                    <tr style={{ height: `${rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end ?? 0)}px` }} />
                  </>
                ) : (
                  rows.map((row, rowIndex) => {
                    // Existing non-virtualized rendering
                    const isGrouped = row.getIsGrouped()
                    const groupingValue = row.groupingValue
                    const subRowCount = row.subRows?.length || 0

                    return (
                      <React.Fragment key={row.id}>
                        <TableRow
                          data-state={row.getIsSelected() && "selected"}
                          style={{
                            ...(enableDensity && density === 'compact' && {
                              [cellWrapping ? 'minHeight' : 'height']: '28px',
                              ...(!cellWrapping && { maxHeight: '28px' }),
                            }),
                            ...(enableDensity && density === 'comfortable' && {
                              [cellWrapping ? 'minHeight' : 'height']: '40px',
                            }),
                            ...(enableDensity && density === 'spacious' && {
                              [cellWrapping ? 'minHeight' : 'height']: '48px',
                            }),
                          }}
                          onClick={() => {
                            if (isGrouped) return
                            if (enableDetailPanel && renderDetailPanel) {
                              handleOpenDetailPanel(row.original)
                            } else {
                              onRowClick?.(row.original)
                            }
                          }}
                          className={cn(
                            !isGrouped && (onRowClick || (enableDetailPanel && renderDetailPanel)) && "cursor-pointer",
                            !isGrouped && rowClassName?.(row.original),
                            enableKeyboardNavigation && focusedRowIndex === rowIndex && "ring-2 ring-primary ring-inset",
                            isGrouped && "bg-muted/50 font-medium",
                            striped && rowIndex % 2 === 1 && "bg-muted/80 hover:bg-muted/90"
                          )}
                        >
                          {row.getVisibleCells().map((cell, index) => {
                            const isPinned = cell.column.getIsPinned()
                            const isLastLeftPinned =
                              isPinned === "left" &&
                              index === leftPinnedColumns.length - 1

                            if (isGrouped) {
                              if (cell.getIsGrouped()) {
                                return (
                                  <TableCell
                                    key={cell.id}
                                    colSpan={row.getVisibleCells().length}
                                    className="py-2"
                                  >
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        row.toggleExpanded()
                                      }}
                                      className="flex items-center gap-2 hover:text-primary"
                                    >
                                      {row.getIsExpanded() ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4" />
                                      )}
                                      <span className="font-medium">
                                        {String(groupingValue) || "(empty)"}
                                      </span>
                                      <Badge variant="secondary" className="ml-2">
                                        {subRowCount} {subRowCount === 1 ? 'item' : 'items'}
                                      </Badge>
                                    </button>
                                  </TableCell>
                                )
                              }
                              return null
                            }

                            return (
                              <TableCell
                                key={cell.id}
                                style={{
                                  width: enableColumnResizing ? cell.column.getSize() : undefined,
                                  minWidth: enableColumnResizing ? (cell.column.columnDef.minSize ?? 40) : undefined,
                                  position: isPinned ? "sticky" : undefined,
                                  left: isPinned === "left" ? getLeftPinOffset(index) : undefined,
                                  right: isPinned === "right" ? 0 : undefined,
                                  zIndex: isPinned === "right" ? 2 : isPinned === "left" ? 1 : undefined,
                                  ...(enableDensity && density === 'compact' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '28px',
                                    ...(!cellWrapping && { maxHeight: '28px' }),
                                    padding: '0',
                                    fontSize: '0.75rem',
                                    lineHeight: '1.3',
                                  }),
                                  ...(enableDensity && density === 'comfortable' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '36px',
                                    padding: '0.5rem',
                                    fontSize: '0.875rem',
                                  }),
                                  ...(enableDensity && density === 'spacious' && {
                                    [cellWrapping ? 'minHeight' : 'height']: '48px',
                                    padding: '1rem',
                                    fontSize: '1rem',
                                  }),
                                }}
                                className={cn(
                                  isPinned && "bg-background",
                                  ...getPinnedColumnClasses(isPinned, isLastLeftPinned),
                                  cellWrapping ? "whitespace-normal break-words" : "truncate"
                                )}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </TableCell>
                            )
                          })}
                        </TableRow>
                        {enableRowExpansion && !isGrouped && row.getIsExpanded() && renderExpandedRow && (() => {
                          const expandedContent = renderExpandedRow(row)
                          if (expandedContent == null) return null
                          return (
                            <TableRow>
                              <TableCell colSpan={row.getVisibleCells().length} className="p-0">
                                <div className={cn("p-4", expandedRowClassName)}>
                                  {expandedContent}
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })()}
                      </React.Fragment>
                    )
                  })
                )
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={finalColumns.length}
                    className="h-48"
                  >
                    {data.length === 0 ? (
                      noDataEmptyState
                    ) : (
                      <NoResultsEmptyState
                        searchTerm={globalFilter}
                        onClear={() => {
                          table.resetColumnFilters()
                          setGlobalFilter("")
                        }}
                      />
                    )}
                  </TableCell>
                </TableRow>
              )}

              {/* Grand Totals Row */}
              {showTotalsRow && calculatedTotals && rows?.length > 0 && (
                <TableRow className="bg-muted/60 font-semibold border-t-2 border-border">
                  {table.getHeaderGroups()[0]?.headers.map((header, index) => {
                    const columnId = header.column.id
                    const isPinned = header.column.getIsPinned()
                    const isLastLeftPinned =
                      isPinned === "left" &&
                      index === leftPinnedColumns.length - 1

                    // First non-utility column shows the "Total" label
                    const isFirstDataColumn = index === 0 ||
                      (index === 1 && (enableRowSelection || enableRowExpansion)) ||
                      (index === 2 && enableRowSelection && enableRowExpansion)

                    // Check if this column has an aggregation configured
                    const aggregationValue = calculatedTotals[columnId]

                    return (
                      <TableCell
                        key={`totals-${header.id}`}
                        style={{
                          width: enableColumnResizing ? header.getSize() : undefined,
                          position: isPinned ? "sticky" : undefined,
                          left: isPinned === "left" ? getLeftPinOffset(index) : undefined,
                          right: isPinned === "right" ? 0 : undefined,
                          zIndex: isPinned === "right" ? 2 : isPinned === "left" ? 1 : undefined,
                        }}
                        className={cn(
                          "bg-muted/60",
                          isPinned && "bg-muted/80",
                          ...getPinnedColumnClasses(isPinned, isLastLeftPinned)
                        )}
                      >
                        {columnId === 'select' || columnId === 'expand' || columnId === 'actions' ? (
                          null
                        ) : isFirstDataColumn && !aggregationValue ? (
                          <span className="text-sm font-bold">{totalsRowLabel}</span>
                        ) : aggregationValue ? (
                          <span className="text-sm tabular-nums">{aggregationValue.formattedValue}</span>
                        ) : null}
                      </TableCell>
                    )
                  })}
                </TableRow>
              )}
            </TableBody>
          </table>
        </div>

        {/* Mobile Card View */}
        {(mobileView === 'card' || renderMobileItem) && (
          <div data-testid="mobile-card-container" className="flex flex-col gap-4 md:hidden">
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <div key={row.id}>
                  {renderMobileItem ? (
                    <div onClick={(e) => {
                      if (onRowClick) onRowClick(row.original)
                      else if (enableDetailPanel && renderDetailPanel) {
                        handleOpenDetailPanel(row.original)
                      }
                    }}>
                      {renderMobileItem(
                        row.original,
                        enableDetailPanel && renderDetailPanel
                          ? () => handleOpenDetailPanel(row.original)
                          : undefined,
                      )}
                    </div>
                  ) : (
                    <DefaultMobileCard
                      row={row}
                      onRowClick={onRowClick}
                      titleColumnId={mobileCardTitleColumn}
                    />
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-md border p-8 text-center text-muted-foreground">
                {data.length === 0 ? (
                  noDataEmptyState
                ) : (
                  <NoResultsEmptyState
                    searchTerm={globalFilter}
                    onClear={() => {
                      table.resetColumnFilters()
                      setGlobalFilter("")
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {showPagination && (
          <div className="border-t border-border">
            <DataTablePagination
              table={table}
              showRowSelection={enableRowSelection}
              pageSizeOptions={pageSizeOptions}
              density={enableDensity ? density : undefined}
              itemLabel={itemLabel}
              showPageSize={showPageSizeSelect}
            />
          </div>
        )}

        {/* Bulk Actions Bar */}
        {enableRowSelection && bulkActions.length > 0 && (
          <DataTableBulkActions
            selectedRows={table.getFilteredSelectedRowModel().rows.map((row) => row.original)}
            actions={bulkActions}
            onClearSelection={() => table.resetRowSelection()}
          />
        )}

        {/* Detail Panel */}
        {enableDetailPanel && renderDetailPanel && (
          <DataTableDetailPanel
            isOpen={isDetailPanelOpen}
            onClose={handleCloseDetailPanel}
            position={detailPanelPosition}
            width={detailPanelWidth}
            data={detailPanelData}
            renderContent={(row) => renderDetailPanel(row, handleCloseDetailPanel)}
            title={detailPanelData && getDetailPanelTitle ? getDetailPanelTitle(detailPanelData) : undefined}
            subtitle={detailPanelData && getDetailPanelSubtitle ? getDetailPanelSubtitle(detailPanelData) : undefined}
            onNext={detailPanelCurrentIndex < table.getRowModel().rows.length - 1 ? handleDetailPanelNext : undefined}
            onPrevious={detailPanelCurrentIndex > 0 ? handleDetailPanelPrevious : undefined}
            currentIndex={detailPanelCurrentIndex}
            totalCount={table.getRowModel().rows.length}
            showNavigation={true}
          />
        )}
      </div>
    </DataTableProvider>
  )
}
