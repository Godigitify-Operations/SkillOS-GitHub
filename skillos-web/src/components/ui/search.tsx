"use client"

import * as React from "react"
import { Search as SearchIcon, X, Loader2 } from "lucide-react"
import { Command as CommandPrimitive } from "cmdk"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"

const searchVariants = cva("relative w-full", {
  variants: {
    size: {
      sm: "[&_input]:h-8 [&_input]:text-xs",
      default: "[&_input]:h-10 [&_input]:text-sm",
      lg: "[&_input]:h-12 [&_input]:text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
})

export interface SearchResult {
  id: string
  label: string
  description?: string
  icon?: React.ReactNode
  category?: string
  metadata?: Record<string, unknown>
}

export interface SearchProps extends VariantProps<typeof searchVariants> {
  placeholder?: string
  value?: string
  onValueChange?: (value: string) => void
  onSearch?: (value: string) => void
  results?: SearchResult[]
  isLoading?: boolean
  showRecent?: boolean
  recentSearches?: string[]
  onClearRecent?: () => void
  onResultClick?: (result: SearchResult) => void
  renderResult?: (result: SearchResult) => React.ReactNode
  className?: string
  disabled?: boolean
}

export const Search = React.forwardRef<HTMLDivElement, SearchProps>(
  (
    {
      placeholder = "Search...",
      value: controlledValue,
      onValueChange,
      onSearch,
      results = [],
      isLoading = false,
      showRecent = false,
      recentSearches = [],
      onClearRecent,
      onResultClick,
      renderResult,
      size,
      className,
      disabled = false,
    },
    ref
  ) => {
    const [value, setValue] = React.useState("")
    const [open, setOpen] = React.useState(false)

    const currentValue =
      controlledValue !== undefined ? controlledValue : value

    const handleValueChange = (newValue: string) => {
      if (controlledValue === undefined) {
        setValue(newValue)
      }
      onValueChange?.(newValue)
      setOpen(newValue.length > 0 || (showRecent && recentSearches.length > 0))
    }

    const handleClear = () => {
      handleValueChange("")
      setOpen(false)
    }

    const handleResultClick = (result: SearchResult) => {
      onResultClick?.(result)
      setOpen(false)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && onSearch) {
        onSearch(currentValue)
        setOpen(false)
      }
      if (e.key === "Escape") {
        setOpen(false)
      }
    }

    const groupedResults = React.useMemo(() => {
      const groups: Record<string, SearchResult[]> = {}
      results.forEach((result) => {
        const category = result.category || "Results"
        if (!groups[category]) {
          groups[category] = []
        }
        groups[category].push(result)
      })
      return groups
    }, [results])

    return (
      <div
        ref={ref}
        className={cn(searchVariants({ size }), className)}
      >
        <Command
          label={placeholder}
          className="overflow-visible bg-transparent"
          shouldFilter={false}
        >
          <div className="group relative rounded-md border border-input bg-background text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <CommandPrimitive.Input
              placeholder={placeholder}
              value={currentValue}
              onValueChange={handleValueChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setOpen(true)}
              disabled={disabled}
              className={cn(
                "flex h-10 w-full rounded-md bg-transparent py-3 pl-9 pr-9 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              )}
            />
            {isLoading ? (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            ) : (
              currentValue && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          <CommandList
            aria-hidden={!open}
            className={cn(
              "absolute top-full z-50 mt-2 w-full rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
              !open && "hidden"
            )}
          >
            {showRecent &&
              currentValue === "" &&
              recentSearches.length > 0 && (
                <CommandGroup heading="Recent Searches">
                  {recentSearches.map((search, index) => (
                    <CommandItem
                      key={`recent-${index}`}
                      value={search}
                      onSelect={() => handleValueChange(search)}
                    >
                      <SearchIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                      {search}
                    </CommandItem>
                  ))}
                  {onClearRecent && (
                    <CommandItem
                      onSelect={onClearRecent}
                      className="justify-center text-xs text-muted-foreground"
                    >
                      Clear recent searches
                    </CommandItem>
                  )}
                </CommandGroup>
              )}

            {currentValue && results.length === 0 && !isLoading && (
              <CommandEmpty>No results found.</CommandEmpty>
            )}

            {Object.entries(groupedResults).map(
              ([category, categoryResults]) => (
                <CommandGroup key={category} heading={category}>
                  {categoryResults.map((result) => (
                    <CommandItem
                      key={result.id}
                      value={result.label}
                      onSelect={() => handleResultClick(result)}
                    >
                      {renderResult ? (
                        renderResult(result)
                      ) : (
                        <div className="flex items-center gap-2 w-full">
                          {result.icon && (
                            <span className="flex-shrink-0">
                              {result.icon}
                            </span>
                          )}
                          <div className="flex-1 overflow-hidden">
                            <div className="truncate">{result.label}</div>
                            {result.description && (
                              <div className="truncate text-xs text-muted-foreground">
                                {result.description}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )
            )}
          </CommandList>
        </Command>
      </div>
    )
  }
)

Search.displayName = "Search"
