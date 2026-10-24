import * as React from "react"
import { Table } from "@tanstack/react-table"
import type { ColumnFilterConfig } from "./data-table"

interface DataTableContextValue<TData> {
  table: Table<TData>
  enableDensity?: boolean
  density?: 'compact' | 'comfortable' | 'spacious'
  onDensityChange?: (density: 'compact' | 'comfortable' | 'spacious') => void
  persistenceKey?: string
  appId?: string
  handleResetView?: () => void
  showColumnFilters?: boolean
  setShowColumnFilters?: (show: boolean) => void
  isFullScreen?: boolean
  setIsFullScreen?: (isFullScreen: boolean) => void
  isLoading?: boolean
  enableRowSelection?: boolean
  enableExport?: boolean
  handleExport?: () => void
  searchPlaceholder?: string
  searchColumn?: string
  globalFilter?: string
  setGlobalFilter?: (value: string) => void
  toolbarActions?: React.ReactNode
  columnFilterConfig?: Record<string, ColumnFilterConfig>
  columnLabels?: Record<string, string>
}

const DataTableContext = React.createContext<DataTableContextValue<unknown> | undefined>(undefined)

export function useDataTableContext<TData>() {
  const context = React.useContext(DataTableContext)
  if (!context) {
    throw new Error("useDataTableContext must be used within a DataTable")
  }
  return context as unknown as DataTableContextValue<TData>
}

export function DataTableProvider<TData>({
  value,
  children,
}: {
  value: DataTableContextValue<TData>
  children: React.ReactNode
}) {
  return (
    <DataTableContext.Provider value={value as unknown as DataTableContextValue<unknown>}>
      {children}
    </DataTableContext.Provider>
  )
}
