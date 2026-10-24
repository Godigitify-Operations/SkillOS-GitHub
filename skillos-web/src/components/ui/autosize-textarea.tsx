"use client"

import * as React from "react"
import TextareaAutosize, { TextareaAutosizeProps } from "react-textarea-autosize"

import { cn } from "@/lib/utils"

export interface AutosizeTextareaProps extends TextareaAutosizeProps {
    className?: string
}

const AutosizeTextarea = React.forwardRef<HTMLTextAreaElement, AutosizeTextareaProps>(
    ({ className, ...props }, ref) => {
        return (
            <TextareaAutosize
                className={cn(
                    "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/30 read-only:bg-muted/10 read-only:text-foreground read-only:cursor-text read-only:focus-visible:ring-0 read-only:focus-visible:border-input/50 transition-all md:text-sm resize-none",
                    className
                )}
                ref={ref}
                {...props}
            />
        )
    }
)
AutosizeTextarea.displayName = "AutosizeTextarea"

export { AutosizeTextarea }
