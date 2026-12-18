"use client"

import * as React from "react"
import { Column } from "@tanstack/react-table"
import { Check, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Separator } from "@/components/ui/separator"

// ============================================================================
// TYPES
// ============================================================================

export interface FacetOption {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
  count?: number
}

interface DataTableFacetedFilterProps<TData, TValue> {
  column?: Column<TData, TValue>
  title?: string
  options: FacetOption[]
}

// ============================================================================
// COMPONENT
// ============================================================================

export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const facets = column?.getFacetedUniqueValues()
  const selectedValues = new Set(column?.getFilterValue() as string[])

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm" className="h-7 border-dashed text-xs px-2 py-0 min-w-0" />
        }
      >
        {title}
        {selectedValues?.size > 0 && (
          <>
            <Separator orientation="vertical" className="mx-1 h-4" />
            <Badge
              variant="secondary"
              className="rounded-sm px-1 font-normal lg:hidden"
            >
              {selectedValues.size}
            </Badge>
            <div className="hidden space-x-1 lg:flex">
              {selectedValues.size > 2 ? (
                <Badge
                  variant="secondary"
                  className="rounded-sm px-1 font-normal"
                >
                  {selectedValues.size} selected
                </Badge>
              ) : (
                options
                  .filter((option) => selectedValues.has(option.value))
                  .map((option) => (
                    <Badge
                      variant="secondary"
                      key={option.value}
                      className="rounded-sm px-1 font-normal"
                    >
                      {option.label}
                    </Badge>
                  ))
              )}
            </div>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selectedValues.has(option.value)
                const count = facets?.get(option.value) ?? 0
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => {
                      if (isSelected) {
                        selectedValues.delete(option.value)
                      } else {
                        selectedValues.add(option.value)
                      }
                      const filterValues = Array.from(selectedValues)
                      column?.setFilterValue(
                        filterValues.length ? filterValues : undefined
                      )
                    }}
                  >
                    <div
                      className={cn(
                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "opacity-50 [&_svg]:invisible"
                      )}
                    >
                      <Check className={cn("h-4 w-4")} />
                    </div>
                    {option.icon && (
                      <option.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                    )}
                    <span>{option.label}</span>
                    {count > 0 && (
                      <span className="ml-auto flex h-4 w-4 items-center justify-center font-mono text-xs">
                        {count}
                      </span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {selectedValues.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => column?.setFilterValue(undefined)}
                    className="justify-center text-center"
                  >
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// ============================================================================
// COMPACT VERSION (for column filters row)
// ============================================================================

interface DataTableFacetedFilterCompactProps<TData> {
  column: Column<TData, unknown>
  options: FacetOption[]
  placeholder?: string
  showCounts?: boolean
}

export function DataTableFacetedFilterCompact<TData>({
  column,
  options,
  placeholder = "All",
  showCounts = true,
}: DataTableFacetedFilterCompactProps<TData>) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const facets = column.getFacetedUniqueValues()
  const selectedValues = new Set((column.getFilterValue() as string[]) || [])

  const filteredOptions = React.useMemo(() => {
    return options.filter((option) =>
      option.label.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [options, searchQuery])

  const handleSelect = (value: string) => {
    const newSelected = new Set(selectedValues)
    if (newSelected.has(value)) {
      newSelected.delete(value)
    } else {
      newSelected.add(value)
    }
    const filterValues = Array.from(newSelected)
    column.setFilterValue(filterValues.length ? filterValues : undefined)
  }

  const handleSelectAll = () => {
    const allValues = filteredOptions.map((opt) => opt.value)
    column.setFilterValue(allValues)
  }

  const handleClearAll = () => {
    column.setFilterValue(undefined)
  }

  const selectedCount = selectedValues.size

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative inline-flex">
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-7 justify-start text-xs px-2 py-0 min-w-0",
                selectedCount > 0 && "border-primary pr-7"
              )}
            />
          }
        >
          {selectedCount > 0 ? (
            <>
              {selectedCount === 1
                ? options.find((opt) => selectedValues.has(opt.value))?.label
                : `${selectedCount} selected`}
            </>
          ) : (
            placeholder
          )}
        </PopoverTrigger>
        {selectedCount > 0 && (
          <button
            type="button"
            aria-label="Clear filter"
            className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-4 w-4 items-center justify-center rounded-sm opacity-70 hover:opacity-100 hover:bg-accent focus:outline-none focus:ring-1 focus:ring-ring"
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleClearAll()
            }}
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      <PopoverContent className="w-[250px] p-0" align="start">
        <div className="flex flex-col">
          {/* Search input */}
          <div className="flex items-center border-b px-3 py-2">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Input
              placeholder={`Search...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-6 border-0 px-2 py-0 text-xs focus-visible:ring-0"
            />
          </div>

          {/* Options list */}
          <div className="max-h-[300px] overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No options found.
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {filteredOptions.map((option) => {
                  const isSelected = selectedValues.has(option.value)
                  const count = facets?.get(option.value) ?? 0

                  return (
                    <div
                      key={option.value}
                      className={cn(
                        "flex items-center space-x-2 rounded-sm px-2 py-1.5 cursor-pointer hover:bg-accent",
                        isSelected && "bg-accent/50"
                      )}
                      onClick={() => handleSelect(option.value)}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleSelect(option.value)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {option.icon && (
                        <option.icon className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="flex-1 text-xs">{option.label}</span>
                      {showCounts && count > 0 && (
                        <Badge variant="secondary" className="ml-auto h-5 px-1 text-[10px] font-mono">
                          {count}
                        </Badge>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between border-t px-3 py-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={handleSelectAll}
              disabled={filteredOptions.length === 0}
            >
              Select all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={handleClearAll}
              disabled={selectedCount === 0}
            >
              Clear
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
