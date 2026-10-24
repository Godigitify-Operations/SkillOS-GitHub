// Main DataTable component and utilities
export {
  DataTable,
  getSelectionColumn,
  getExpansionColumn,
  exportToCSV,
  deriveDefaultHiddenVisibility,
  type DataTableProps,
  type DataTableColumnMeta,
  type ColumnFilterConfig,
} from "./data-table"

export { useDataTableContext, DataTableProvider } from "./data-table-context"

// DataTable sub-components
export { DataTableColumnHeader } from "./data-table-column-header"
export { DataTablePagination } from "./data-table-pagination"
export { DataTableToolbar } from "./data-table-toolbar"
export { DataTableViewOptions } from "./data-table-view-options"
export { DataTableFacetedFilter } from "./data-table-faceted-filter"
export { DataTableDetailPanel } from "./data-table-detail-panel"
export { DataTableBulkActions, type BulkAction } from "./data-table-bulk-actions"
export { EditableCell, type EditableCellProps } from "./data-table-editable-cell"
export { DataTableDateRangeFilter } from "./data-table-date-range-filter"
export { DataTableFilterIndicator, type DataTableFilterIndicatorProps } from "./data-table-filter-indicator"
export {
  DataTableEmptyState,
  NoDataEmptyState,
  NoResultsEmptyState,
  type NoDataEmptyStateProps,
} from "./data-table-empty-state"

// Column filter components and types
export {
  DataTableColumnFilter,
  DataTableFilterRow,
  type ColumnFilterType,
  type ColumnFilterOption,
  type ColumnFilterMeta,
} from "./data-table-column-filter"

// Re-export types for convenience (with aliases to avoid conflicts)
export type { ColumnDef, ColumnDef as DataTableColumnDef, Row } from '@tanstack/react-table'
export type { Table as DataTableInstance, Table as DataTableType } from '@tanstack/react-table'
export type {
  OnChangeFn,
  VisibilityState,
  ColumnSizingState,
  ColumnOrderState,
  ColumnPinningState,
  RowSelectionState,
  ExpandedState,
  GroupingState,
} from '@tanstack/react-table'

// Aggregation utilities (used by consumers building their own totals rows)
export {
  aggregationFunctions,
  aggregationLabels,
  calculateAggregation,
  calculateAggregations,
  extractNumericValues,
  formatAggregationValue,
  groupDataByFields,
  calculateSubtotals,
  type AggregationFn,
  type ColumnAggregationConfig,
  type AggregationResult,
} from './data-table-aggregations'
