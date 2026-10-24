"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const chipVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border-input bg-background hover:bg-accent hover:text-accent-foreground",
        success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
        warning: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100",
        error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100",
        info: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100",
        softPrimary: "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10",
        softSuccess: "border-green-500/40 bg-green-500/5 text-green-700 dark:text-green-400 hover:bg-green-500/10",
        softWarning: "border-yellow-500/40 bg-yellow-500/5 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-500/10",
        softError: "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-400 hover:bg-red-500/10",
        softInfo: "border-blue-500/40 bg-blue-500/5 text-blue-700 dark:text-blue-400 hover:bg-blue-500/10",
      },
      size: {
        sm: "text-xs h-5",
        md: "text-sm h-6",
        lg: "text-base h-7",
      },
      borderWidth: {
        "0": "border-0",
        "1": "border",
        "2": "border-2",
        "4": "border-4",
        "8": "border-8",
      }
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

export interface ChipProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof chipVariants> {
  label: string
  onRemove?: () => void
  icon?: React.ReactNode
  avatar?: React.ReactNode
  disabled?: boolean
  borderColor?: string // e.g., "border-red-500", "border-blue-400", etc.
}

const Chip = React.forwardRef<HTMLDivElement, ChipProps>(
  (
    {
      className,
      variant,
      size,
      label,
      onRemove,
      icon,
      avatar,
      disabled = false,
      borderColor,
      borderWidth,
      onClick,
      ...props
    },
    ref
  ) => {
    const isClickable = !!onClick && !disabled
    const isRemovable = !!onRemove && !disabled

    // Determine default border width for specific variants
    const finalBorderWidth = (borderWidth ||
      (variant === "outline" || (variant as string)?.startsWith("soft") ? "1" : "0")) as "0" | "1" | "2" | "4" | "8"

    return (
      <div
        ref={ref}
        className={cn(
          chipVariants({ variant, size, borderWidth: finalBorderWidth }),
          isClickable && "cursor-pointer",
          disabled && "opacity-50 cursor-not-allowed",
          borderColor,
          className
        )}
        onClick={disabled ? undefined : onClick}
        role={isClickable ? "button" : undefined}
        tabIndex={isClickable ? 0 : undefined}
        {...props}
      >
        {avatar && <span className="flex-shrink-0">{avatar}</span>}
        {icon && <span className="flex-shrink-0 h-4 w-4">{icon}</span>}
        <span className="truncate">{label}</span>
        {isRemovable && (
          <button
            type="button"
            className="relative flex-shrink-0 rounded-full p-0.5 transition-colors after:absolute after:-inset-1 hover:bg-black/10 dark:hover:bg-white/10"
            onClick={(e) => {
              e.stopPropagation()
              onRemove?.()
            }}
            aria-label="Remove"
            disabled={disabled}
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    )
  }
)
Chip.displayName = "Chip"

// ChipGroup component for managing multiple chips
export interface ChipGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  chips: Array<{
    id: string | number
    label: string
    variant?: ChipProps["variant"]
    icon?: React.ReactNode
  }>
  onRemove?: (id: string | number) => void
  size?: ChipProps["size"]
  max?: number
}

const ChipGroup = React.forwardRef<HTMLDivElement, ChipGroupProps>(
  ({ className, chips, onRemove, size, max, ...props }, ref) => {
    const visibleChips = max ? chips.slice(0, max) : chips
    const remainingCount = chips.length - visibleChips.length

    return (
      <div
        ref={ref}
        className={cn("flex flex-wrap items-center gap-2", className)}
        {...props}
      >
        {visibleChips.map((chip) => (
          <Chip
            key={chip.id}
            label={chip.label}
            variant={chip.variant}
            size={size}
            icon={chip.icon}
            onRemove={onRemove ? () => onRemove(chip.id) : undefined}
          />
        ))}
        {remainingCount > 0 && (
          <Chip label={`+${remainingCount} more`} variant="outline" size={size} />
        )}
      </div>
    )
  }
)
ChipGroup.displayName = "ChipGroup"

// Input with chips (for tagging)
export interface ChipInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  chips: Array<{
    id: string | number
    label: string
  }>
  onRemoveChip?: (id: string | number) => void
  onAddChip?: (label: string) => void
  chipSize?: ChipProps["size"]
  chipVariant?: ChipProps["variant"]
  inputPlaceholder?: string
}

const ChipInput = React.forwardRef<HTMLInputElement, ChipInputProps>(
  (
    {
      className,
      chips,
      onRemoveChip,
      onAddChip,
      chipSize = "sm",
      chipVariant = "default",
      inputPlaceholder = "Type and press Enter...",
      ...props
    },
    ref
  ) => {
    const [inputValue, setInputValue] = React.useState("")

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && inputValue.trim() && onAddChip) {
        e.preventDefault()
        onAddChip(inputValue.trim())
        setInputValue("")
      } else if (e.key === "Backspace" && !inputValue && chips.length > 0 && onRemoveChip) {
        onRemoveChip(chips[chips.length - 1].id)
      }
    }

    return (
      <div
        className={cn(
          "flex min-h-10 w-full flex-wrap items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          className
        )}
      >
        {chips.map((chip) => (
          <Chip
            key={chip.id}
            label={chip.label}
            size={chipSize}
            variant={chipVariant}
            onRemove={onRemoveChip ? () => onRemoveChip(chip.id) : undefined}
          />
        ))}
        <input
          ref={ref}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={chips.length === 0 ? inputPlaceholder : ""}
          className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground min-w-[120px]"
          {...props}
        />
      </div>
    )
  }
)
ChipInput.displayName = "ChipInput"

export { Chip, ChipGroup, ChipInput }
