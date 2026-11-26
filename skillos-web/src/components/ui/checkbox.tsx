"use client"

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { Check, Minus } from "lucide-react"

import { cn } from "@/lib/utils"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer group flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-slate-300 bg-white transition-all outline-none cursor-pointer hover:border-slate-400 focus-visible:border-[#364DD2] focus-visible:ring-3 focus-visible:ring-[#364DD2]/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[checked]:border-[#364DD2] data-[checked]:bg-[#364DD2] data-[checked]:text-white data-checked:border-[#364DD2] data-checked:bg-[#364DD2] data-checked:text-white data-[indeterminate]:border-[#364DD2] data-[indeterminate]:bg-[#364DD2] data-[indeterminate]:text-white data-indeterminate:border-[#364DD2] data-indeterminate:bg-[#364DD2] data-indeterminate:text-white dark:border-slate-600 dark:bg-slate-900 dark:hover:border-slate-500 dark:data-[checked]:border-[#364DD2] dark:data-[checked]:bg-[#364DD2] dark:data-[indeterminate]:border-[#364DD2] dark:data-[indeterminate]:bg-[#364DD2]",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-white transition-none"
      >
        <Check className="size-3 stroke-[3] group-data-[indeterminate]:hidden" />
        <Minus className="size-3 stroke-[3] hidden group-data-[indeterminate]:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
