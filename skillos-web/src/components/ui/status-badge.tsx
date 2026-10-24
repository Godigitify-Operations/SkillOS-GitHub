import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const statusBadgeVariants = cva(
  "inline-flex items-center justify-center rounded-full",
  {
    variants: {
      variant: {
        default: "bg-gray-400",
        online: "bg-green-500",
        offline: "bg-gray-400",
        busy: "bg-red-500",
        away: "bg-yellow-500",
        success: "bg-green-500",
        warning: "bg-yellow-500",
        error: "bg-red-500",
        info: "bg-blue-500",
      },
      size: {
        sm: "h-2 w-2",
        default: "h-2.5 w-2.5",
        lg: "h-3 w-3",
      },
      ping: {
        true: "relative",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      ping: false,
    },
  }
)

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusBadgeVariants> {
  label?: string
  showLabel?: boolean
}

const StatusBadge = React.forwardRef<HTMLSpanElement, StatusBadgeProps>(
  ({ className, variant, size, ping, label, showLabel = false, ...props }, ref) => {
    const badge = (
      <span
        ref={ref}
        className={cn(statusBadgeVariants({ variant, size, ping }), className)}
        {...props}
      >
        {ping && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-current" />
        )}
      </span>
    )

    if (showLabel && label) {
      return (
        <span className="inline-flex items-center gap-2">
          {badge}
          <span className="text-xs text-muted-foreground">{label}</span>
        </span>
      )
    }

    return badge
  }
)
StatusBadge.displayName = "StatusBadge"

// Status Indicator (alternative with border for overlaying on avatars)
const statusIndicatorVariants = cva(
  "absolute rounded-full border-2 border-background",
  {
    variants: {
      variant: {
        default: "bg-gray-400",
        online: "bg-green-500",
        offline: "bg-gray-400",
        busy: "bg-red-500",
        away: "bg-yellow-500",
      },
      size: {
        sm: "h-2.5 w-2.5",
        default: "h-3 w-3",
        lg: "h-3.5 w-3.5",
      },
      position: {
        "top-right": "top-0 right-0",
        "top-left": "top-0 left-0",
        "bottom-right": "bottom-0 right-0",
        "bottom-left": "bottom-0 left-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      position: "bottom-right",
    },
  }
)

export interface StatusIndicatorProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusIndicatorVariants> {
  ping?: boolean
}

const StatusIndicator = React.forwardRef<HTMLSpanElement, StatusIndicatorProps>(
  ({ className, variant, size, position, ping = false, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          statusIndicatorVariants({ variant, size, position }),
          ping && "relative",
          className
        )}
        {...props}
      >
        {ping && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-current" />
        )}
      </span>
    )
  }
)
StatusIndicator.displayName = "StatusIndicator"

export { StatusBadge, StatusIndicator, statusBadgeVariants, statusIndicatorVariants }
