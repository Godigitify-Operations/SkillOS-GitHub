"use client"

import { Table } from "@tanstack/react-table"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  searchPlaceholder?: string
  searchColumn?: string
  searchClassName?: string
  globalFilter: string
  setGlobalFilter: (value: string) => void
  children?: React.ReactNode
  /** Hide just the search input, keeping any children (e.g. a filter indicator, custom actions) visible. Defaults to true. */
  showSearch?: boolean
}

export function DataTableToolbar<TData>({
  table,
  searchPlaceholder = "Search...",
  searchColumn,
  searchClassName,
  globalFilter,
  setGlobalFilter,
  children,
  showSearch = true,
}: DataTableToolbarProps<TData>) {
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    if (searchColumn) {
      table.getColumn(searchColumn)?.setFilterValue(value)
    } else {
      // Update both the React state and the table's internal state
      setGlobalFilter(value)
      table.setGlobalFilter(value)
    }
  }

  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {showSearch && (
        <Input
          placeholder={searchPlaceholder}
          value={
            searchColumn
              ? (table.getColumn(searchColumn)?.getFilterValue() as string) ?? ""
              : globalFilter
          }
          onChange={handleSearchChange}
          className={cn("h-8 w-[200px] sm:w-[300px] lg:w-[380px]", searchClassName)}
        />
      )}
      {children}
    </div>
  )
}
