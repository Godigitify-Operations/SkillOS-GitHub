"use client"

import * as React from "react"
import { Check, Loader2, Pencil, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export type EditVariant = 'text' | 'number' | 'select' | 'date'
type EditableValue = string | number | null | undefined

export interface EditableCellProps<TData> {
  value: EditableValue
  row: TData
  columnId: string
  variant?: EditVariant
  options?: { label: string; value: string }[]
  onSave: (rowData: TData, columnId: string, value: EditableValue) => Promise<void>
  validate?: (value: EditableValue) => string | undefined
  format?: (value: EditableValue) => string
  trigger?: 'click' | 'doubleClick'
  autoSaveOnSelect?: boolean
  className?: string
}

export function EditableCell<TData>({
  value: initialValue,
  row,
  columnId,
  variant = 'text',
  options,
  onSave,
  validate,
  format,
  trigger = 'click',
  autoSaveOnSelect = true,
  className,
}: EditableCellProps<TData>) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [value, setValue] = React.useState(initialValue)
  const [error, setError] = React.useState<string>()
  const [isSaving, setIsSaving] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const selectRef = React.useRef<HTMLSelectElement>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)

  // Update value when initialValue changes
  React.useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  // Focus input when editing starts
  React.useEffect(() => {
    if (isEditing) {
      const control = variant === 'select' ? selectRef.current : inputRef.current
      if (control) {
        control.focus()
      }
    }
  }, [isEditing, variant])

  const handleStartEdit = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    setIsEditing(true)
    setError(undefined)
  }

  const handleCancel = (e?: React.SyntheticEvent) => {
    if (e) {
      e.stopPropagation()
    }
    setValue(initialValue)
    setIsEditing(false)
    setError(undefined)
  }

  const handleSave = async (overrideValue?: EditableValue) => {
    const valToSave = overrideValue !== undefined ? overrideValue : value

    // Validate
    if (validate) {
      const validationError = validate(valToSave)
      if (validationError) {
        setError(validationError)
        return
      }
    }

    // Don't save if value hasn't changed
    if (valToSave === initialValue) {
      setIsEditing(false)
      return
    }

    try {
      setIsSaving(true)
      await onSave(row, columnId, valToSave)
      setIsEditing(false)
      setError(undefined)
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : 'Failed to save')
    } finally {
      setIsSaving(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      e.stopPropagation()
      void handleSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      handleCancel(e)
    }
  }

  const displayValue = format ? format(value) : String(value ?? '')

  if (isEditing) {
    return (
      <div
        ref={containerRef}
        className={cn("flex items-center gap-1 min-w-[120px]", className)}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        {variant === 'select' && options ? (
          <select
            ref={selectRef}
            value={value ?? ''}
            disabled={isSaving}
            onChange={(e) => {
              const newVal = e.target.value
              setValue(newVal)
              if (autoSaveOnSelect) {
                void handleSave(newVal)
              }
            }}
            onKeyDown={handleKeyDown}
            className="h-7 w-full rounded-md border border-input bg-background px-2 py-0 text-xs shadow-xs focus:outline-hidden focus:ring-1 focus:ring-ring"
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <Input
            ref={inputRef}
            type={variant === 'number' ? 'number' : variant === 'date' ? 'date' : 'text'}
            value={value ?? ''}
            disabled={isSaving}
            onChange={(e) => setValue(variant === 'number' ? parseFloat(e.target.value) : e.target.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              "h-7 w-full px-2 py-0 text-xs",
              error && "border-destructive"
            )}
          />
        )}

        {(!autoSaveOnSelect || variant !== 'select') && (
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 hover:bg-muted"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation()
              void handleSave()
            }}
            disabled={isSaving}
            title="Save"
          >
            {isSaving ? (
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            ) : (
              <Check className="h-3.5 w-3.5 text-green-600" />
            )}
          </Button>
        )}

        <Button
          size="sm"
          variant="ghost"
          className="h-6 w-6 p-0 hover:bg-muted"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleCancel}
          disabled={isSaving}
          title="Cancel"
        >
          <X className="h-3.5 w-3.5 text-destructive" />
        </Button>

        {error && (
          <span className="ml-1 text-[11px] text-destructive whitespace-nowrap" title={error}>
            {error}
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "group/cell inline-flex items-center gap-1.5 cursor-pointer rounded px-2 py-1 transition-colors hover:bg-muted/70",
        "min-h-[26px] text-xs leading-none border border-transparent hover:border-border",
        className
      )}
      onClick={trigger === 'click' ? handleStartEdit : undefined}
      onDoubleClick={handleStartEdit}
      title={trigger === 'doubleClick' ? "Double-click to edit" : "Click to edit"}
    >
      <span className="truncate">{displayValue || <span className="text-muted-foreground italic">Empty</span>}</span>
      <Pencil className="h-3 w-3 text-muted-foreground/60 opacity-0 group-hover/cell:opacity-100 transition-opacity shrink-0" />
      {error && (
        <span className="ml-1 text-[11px] text-destructive">{error}</span>
      )}
    </div>
  )
}

