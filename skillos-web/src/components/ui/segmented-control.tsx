"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const segmentedControlVariants = cva(
  "inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-foreground/70",
  {
    variants: {
      size: {
        sm: "h-8 text-xs",
        default: "h-9 text-sm",
        lg: "h-10 text-base",
      },
      variant: {
        default: "bg-muted",
        outline: "border border-input bg-transparent",
      },
    },
    defaultVariants: {
      size: "default",
      variant: "default",
    },
  }
)

const segmentedControlItemVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "",
        outline: "",
      },
      active: {
        true: "shadow",
        false: "hover:bg-muted-foreground/10",
      },
    },
    compoundVariants: [
      {
        variant: "default",
        active: true,
        class: "bg-background text-foreground",
      },
      {
        variant: "outline",
        active: true,
        class: "bg-secondary text-secondary-foreground",
      },
    ],
    defaultVariants: {
      active: false,
      variant: "default",
    },
  }
)

export interface SegmentedControlOption {
  value: string
  label: string
  icon?: React.ReactNode
  description?: string
  disabled?: boolean
}

export interface SegmentedControlProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange">,
    VariantProps<typeof segmentedControlVariants> {
  options: SegmentedControlOption[]
  value: string
  onChange: (value: string) => void
  name?: string
}

const SegmentedControl = React.forwardRef<
  HTMLDivElement,
  SegmentedControlProps
>(
  (
    {
      className,
      size,
      variant = "default",
      options,
      value,
      onChange,
      name,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        role="tablist"
        className={cn(segmentedControlVariants({ size, variant }), className)}
        {...props}
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={value === option.value}
            aria-controls={name ? `${name}-${option.value}` : undefined}
            disabled={option.disabled}
            onClick={() => !option.disabled && onChange(option.value)}
            className={cn(
              segmentedControlItemVariants({
                active: value === option.value,
                variant,
              }),
              "flex items-center gap-2"
            )}
          >
            {option.icon && (
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {option.icon}
              </span>
            )}
            {option.label && <span>{option.label}</span>}
            {option.description && value === option.value && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {option.description}
              </span>
            )}
          </button>
        ))}
      </div>
    )
  }
)
SegmentedControl.displayName = "SegmentedControl"

export { SegmentedControl, segmentedControlVariants }
