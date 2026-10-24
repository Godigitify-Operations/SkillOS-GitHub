"use client"

import { Column } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff, Pin, PinOff, Group, Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>
  title: string
  enablePinning?: boolean
  enableGrouping?: boolean
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
  enablePinning = true,
  enableGrouping = true,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const canGroup = enableGrouping && column.getCanGroup()

  if (!column.getCanSort() && !column.getCanHide() && !enablePinning && !canGroup) {
    return <div className={cn(className)}>{title}</div>
  }

  const isPinned = column.getIsPinned()
  const isGrouped = column.getIsGrouped()

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <DropdownMenu>
        {/* `ghost` already styles `aria-expanded` (Base UI's open indicator), so
            no extra open-state class is needed here. */}
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="sm" className="-ml-3 h-8 uppercase" />
          }
        >
          <span>{title}</span>
          {column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ChevronsUpDown className="ml-2 h-4 w-4" />
          )}
          {isPinned && <Pin className="ml-1 h-3 w-3 text-primary" />}
          {isGrouped && <Group className="ml-1 h-3 w-3 text-primary" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {column.getCanSort() && (
            <>
              <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
                <ArrowUp className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                Sort Ascending
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
                <ArrowDown className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                Sort Descending
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => column.clearSorting()}
                disabled={!column.getIsSorted()}
              >
                <ChevronsUpDown className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                Clear Sort
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {enablePinning && (
            <>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Pin className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                  Pin Column
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem
                    onClick={() => column.pin("left")}
                    disabled={isPinned === "left"}
                  >
                    Pin Left
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => column.pin("right")}
                    disabled={isPinned === "right"}
                  >
                    Pin Right
                  </DropdownMenuItem>
                  {isPinned && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => column.pin(false)}>
                        <PinOff className="mr-2 h-3.5 w-3.5" />
                        Unpin
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
            </>
          )}
          {canGroup && (
            <>
              <DropdownMenuItem onClick={() => column.toggleGrouping()}>
                {isGrouped ? (
                  <Check className="mr-2 h-3.5 w-3.5 text-primary" />
                ) : (
                  <Group className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
                )}
                {isGrouped ? "Ungroup" : "Group by this column"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {column.getCanHide() && (
            <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
              <EyeOff className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
              Hide
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
